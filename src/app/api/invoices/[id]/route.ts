import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { invoiceUpdateSchema, formatZodError } from "@/lib/validation";
import { calculateEarnedCents, getEffectiveDurationSeconds } from "@/lib/money";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { id } = await context.params;
    const invoice = await prisma.invoice.findFirst({
      where: { id, userId: user.id },
      include: {
        client: true,
        timeEntries: {
          orderBy: { startTime: "asc" },
          include: {
            project: {
              select: { id: true, name: true, code: true },
            },
          },
        },
        customItems: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // Backfill publicToken lazily if an older invoice didn't have one
    let publicToken = invoice.publicToken;
    if (!publicToken) {
      publicToken = crypto.randomBytes(16).toString("hex");
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { publicToken },
      });
    }

    return NextResponse.json({
      invoice: {
        ...invoice,
        publicToken,
        timeEntries: invoice.timeEntries.map((entry) => {
          const durationSeconds = getEffectiveDurationSeconds(entry);
          return {
            id: entry.id,
            projectId: entry.project.id,
            projectName: entry.project.name,
            projectCode: entry.project.code,
            description: entry.description,
            startTime: entry.startTime,
            endTime: entry.endTime,
            durationSeconds,
            hourlyRateCentsSnapshot: entry.hourlyRateCentsSnapshot,
            earnedCents: calculateEarnedCents(durationSeconds, entry.hourlyRateCentsSnapshot),
          };
        }),
      },
      issuer: {
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        businessAddress: user.businessAddress,
        taxId: user.taxId,
        paymentUrl: user.paymentUrl,
        invoiceIssuerMode: user.invoiceIssuerMode,
      },
    });
  } catch (err) {
    console.error("GET /api/invoices/[id] error:", err);
    return NextResponse.json({ error: "Failed to load invoice" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { id } = await context.params;
    const existing = await prisma.invoice.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = invoiceUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const now = new Date();
    const statusUpdate: {
      status?: "DRAFT" | "SENT" | "PAID";
      sentAt?: Date | null;
      paidAt?: Date | null;
    } = {};

    if (parsed.data.status) {
      statusUpdate.status = parsed.data.status;
      if (parsed.data.status === "DRAFT") {
        statusUpdate.sentAt = null;
        statusUpdate.paidAt = null;
      } else if (parsed.data.status === "SENT") {
        statusUpdate.sentAt = existing.sentAt ?? now;
        statusUpdate.paidAt = null;
      } else if (parsed.data.status === "PAID") {
        statusUpdate.sentAt = existing.sentAt ?? now;
        statusUpdate.paidAt = existing.paidAt ?? now;
      }
    }

    const updated = await prisma.invoice.update({
      where: { id: existing.id },
      data: {
        ...statusUpdate,
        ...(parsed.data.dueDate !== undefined ? { dueDate: new Date(parsed.data.dueDate) } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
        ...(parsed.data.regeneratePublicToken
          ? { publicToken: crypto.randomBytes(16).toString("hex") }
          : {}),
      },
      include: {
        client: true,
      },
    });

    return NextResponse.json({ invoice: updated });
  } catch (err) {
    console.error("PATCH /api/invoices/[id] error:", err);
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { id } = await context.params;
    const existing = await prisma.invoice.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    if (existing.status === "PAID") {
      return NextResponse.json({ error: "Paid invoices cannot be deleted" }, { status: 409 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.timeEntry.updateMany({
        where: { invoiceId: existing.id, userId: user.id },
        data: { invoiceId: null },
      });
      await tx.invoice.delete({ where: { id: existing.id } });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/invoices/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete invoice" }, { status: 500 });
  }
}
