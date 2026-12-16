import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { invoiceCreateSchema, formatZodError } from "@/lib/validation";
import {
  calculateEarnedCents,
  calculateTaxCents,
  getEffectiveDurationSeconds,
} from "@/lib/money";
import { isInvoiceOverdue } from "@/lib/invoice-helpers";

export async function GET() {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const [invoices, uninvoicedEntries, allClients] = await Promise.all([
      prisma.invoice.findMany({
        where: { userId: user.id },
        orderBy: [{ issueDate: "desc" }, { createdAt: "desc" }],
        include: {
          client: {
            select: {
              id: true,
              name: true,
              company: true,
              email: true,
              currency: true,
            },
          },
          _count: {
            select: { timeEntries: true, customItems: true },
          },
        },
      }),
      prisma.timeEntry.findMany({
        where: {
          userId: user.id,
          billable: true,
          invoiceId: null,
          endTime: { not: null },
        },
        select: {
          id: true,
          startTime: true,
          endTime: true,
          durationSeconds: true,
          hourlyRateCentsSnapshot: true,
          project: {
            select: {
              client: {
                select: {
                  id: true,
                  name: true,
                  company: true,
                  email: true,
                  currency: true,
                },
              },
            },
          },
        },
      }),
      prisma.client.findMany({
        where: { userId: user.id, archived: false },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          company: true,
          email: true,
          currency: true,
          notes: true,
        },
      }),
    ]);

    const byClientMap = new Map<
      string,
      {
        clientId: string;
        clientName: string;
        company: string | null;
        email: string | null;
        currency: string;
        entryCount: number;
        totalSeconds: number;
        totalCents: number;
      }
    >();

    for (const entry of uninvoicedEntries) {
      const client = entry.project.client;
      const secs = getEffectiveDurationSeconds(entry);
      const cents = calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot);
      const existing = byClientMap.get(client.id) ?? {
        clientId: client.id,
        clientName: client.name,
        company: client.company,
        email: client.email,
        currency: client.currency || "USD",
        entryCount: 0,
        totalSeconds: 0,
        totalCents: 0,
      };
      existing.entryCount += 1;
      existing.totalSeconds += secs;
      existing.totalCents += cents;
      byClientMap.set(client.id, existing);
    }

    const uninvoicedClients = Array.from(byClientMap.values()).sort(
      (a, b) => b.totalCents - a.totalCents
    );

    const draftByCurrency: Record<string, number> = {};
    const sentByCurrency: Record<string, number> = {};
    const paidByCurrency: Record<string, number> = {};
    const uninvoicedByCurrency: Record<string, number> = {};
    let overdueCount = 0;

    for (const c of uninvoicedClients) {
      uninvoicedByCurrency[c.currency] = (uninvoicedByCurrency[c.currency] ?? 0) + c.totalCents;
    }

    for (const inv of invoices) {
      const cur = inv.currency || "USD";
      if (inv.status === "DRAFT") draftByCurrency[cur] = (draftByCurrency[cur] ?? 0) + inv.totalCents;
      if (inv.status === "SENT") {
        sentByCurrency[cur] = (sentByCurrency[cur] ?? 0) + inv.totalCents;
        if (isInvoiceOverdue(inv.status, inv.dueDate)) {
          overdueCount += 1;
        }
      }
      if (inv.status === "PAID") paidByCurrency[cur] = (paidByCurrency[cur] ?? 0) + inv.totalCents;
    }

    return NextResponse.json({
      invoices: invoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        publicToken: inv.publicToken,
        currency: inv.currency,
        status: inv.status,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        subtotalCents: inv.subtotalCents,
        taxRateBps: inv.taxRateBps,
        taxCents: inv.taxCents,
        totalCents: inv.totalCents,
        notes: inv.notes,
        sentAt: inv.sentAt,
        paidAt: inv.paidAt,
        entryCount: inv._count.timeEntries,
        customItemCount: inv._count.customItems,
        client: inv.client,
      })),
      uninvoicedClients,
      clients: allClients,
      issuer: {
        name: user.name,
        businessName: user.businessName,
        invoiceIssuerMode: user.invoiceIssuerMode,
        paymentUrl: user.paymentUrl,
      },
      totals: {
        draftByCurrency,
        sentByCurrency,
        paidByCurrency,
        uninvoicedByCurrency,
        overdueCount,
      },
    });
  } catch (err) {
    console.error("GET /api/invoices error:", err);
    return NextResponse.json({ error: "Failed to load invoices" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = invoiceCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { clientId, timeEntryIds, customItems, issueDate, dueDate, taxRateBps, notes } =
      parsed.data;
    const uniqueIds = Array.from(new Set(timeEntryIds));

    const client = await prisma.client.findFirst({
      where: { id: clientId, userId: user.id },
    });
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const invoice = await prisma.$transaction(async (tx) => {
      let entriesSubtotalCents = 0;
      let validEntries: { id: string }[] = [];

      if (uniqueIds.length > 0) {
        const entries = await tx.timeEntry.findMany({
          where: {
            id: { in: uniqueIds },
            userId: user.id,
            billable: true,
            invoiceId: null,
            endTime: { not: null },
            project: { clientId: client.id },
          },
          select: {
            id: true,
            startTime: true,
            endTime: true,
            durationSeconds: true,
            hourlyRateCentsSnapshot: true,
          },
        });

        if (entries.length !== uniqueIds.length) {
          throw new Error("INVALID_ENTRIES");
        }

        entriesSubtotalCents = entries.reduce((sum, entry) => {
          const secs = getEffectiveDurationSeconds(entry);
          return sum + calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot);
        }, 0);
        validEntries = entries;
      }

      const normalizedCustomItems = customItems.map((item) => ({
        description: item.description,
        kind: item.kind,
        quantity: item.quantity,
        unitAmountCents: item.unitAmountCents,
        totalCents: item.quantity * item.unitAmountCents,
      }));

      const customSubtotalCents = normalizedCustomItems.reduce(
        (sum, item) => sum + item.totalCents,
        0
      );

      const subtotalCents = entriesSubtotalCents + customSubtotalCents;
      const taxCents = calculateTaxCents(subtotalCents, taxRateBps);
      const totalCents = subtotalCents + taxCents;

      const year = new Date(issueDate).getFullYear();
      const prefix = `INV-${year}-`;
      const existingNumbers = await tx.invoice.findMany({
        where: {
          userId: user.id,
          invoiceNumber: { startsWith: prefix },
        },
        select: { invoiceNumber: true },
      });

      let maxSeq = 0;
      for (const row of existingNumbers) {
        const tail = parseInt(row.invoiceNumber.slice(prefix.length), 10);
        if (!Number.isNaN(tail) && tail > maxSeq) maxSeq = tail;
      }
      const invoiceNumber = `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
      const publicToken = crypto.randomBytes(16).toString("hex");

      const created = await tx.invoice.create({
        data: {
          userId: user.id,
          clientId: client.id,
          invoiceNumber,
          publicToken,
          currency: client.currency || "USD",
          status: "DRAFT",
          issueDate: new Date(issueDate),
          dueDate: new Date(dueDate),
          subtotalCents,
          taxRateBps,
          taxCents,
          totalCents,
          notes: notes || null,
          ...(normalizedCustomItems.length > 0
            ? {
                customItems: {
                  create: normalizedCustomItems,
                },
              }
            : {}),
        },
        include: {
          client: { select: { id: true, name: true, company: true, email: true, currency: true } },
          customItems: true,
        },
      });

      if (validEntries.length > 0) {
        await tx.timeEntry.updateMany({
          where: { id: { in: validEntries.map((e) => e.id) } },
          data: { invoiceId: created.id },
        });
      }

      return created;
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "INVALID_ENTRIES") {
      return NextResponse.json(
        {
          error:
            "One or more selected time entries are already invoiced, running, non-billable, or belong to another client",
        },
        { status: 409 }
      );
    }
    console.error("POST /api/invoices error:", err);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}
