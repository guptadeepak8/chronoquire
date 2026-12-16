import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { clientCreateSchema, formatZodError } from "@/lib/validation";
import { calculateEarnedCents, getEffectiveDurationSeconds } from "@/lib/money";

export async function GET() {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const clients = await prisma.client.findMany({
      where: { userId: user.id },
      orderBy: [{ archived: "asc" }, { createdAt: "desc" }],
      include: {
        projects: {
          select: {
            id: true,
            status: true,
            timeEntries: {
              select: {
                startTime: true,
                endTime: true,
                durationSeconds: true,
                hourlyRateCentsSnapshot: true,
                billable: true,
                invoiceId: true,
              },
            },
          },
        },
        invoices: {
          select: {
            id: true,
            status: true,
            totalCents: true,
          },
        },
      },
    });

    const data = clients.map((client) => {
      let uninvoicedSeconds = 0;
      let uninvoicedCents = 0;
      let totalLoggedSeconds = 0;

      for (const project of client.projects) {
        for (const entry of project.timeEntries) {
          const secs = getEffectiveDurationSeconds(entry);
          totalLoggedSeconds += secs;
          if (entry.endTime && entry.billable && !entry.invoiceId) {
            uninvoicedSeconds += secs;
            uninvoicedCents += calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot);
          }
        }
      }

      const billedTotalCents = client.invoices.reduce((sum, inv) => sum + inv.totalCents, 0);
      const activeProjectCount = client.projects.filter((p) => p.status === "ACTIVE").length;

      return {
        id: client.id,
        name: client.name,
        company: client.company,
        email: client.email,
        address: client.address,
        notes: client.notes,
        currency: client.currency,
        archived: client.archived,
        createdAt: client.createdAt,
        projectCount: client.projects.length,
        activeProjectCount,
        invoiceCount: client.invoices.length,
        totalLoggedSeconds,
        uninvoicedSeconds,
        uninvoicedCents,
        billedTotalCents,
      };
    });

    return NextResponse.json({ clients: data });
  } catch (err) {
    console.error("GET /api/clients error:", err);
    return NextResponse.json({ error: "Failed to load clients" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = clientCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const client = await prisma.client.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        company: parsed.data.company || null,
        email: parsed.data.email || null,
        address: parsed.data.address || null,
        notes: parsed.data.notes || null,
        currency: parsed.data.currency ?? "USD",
      },
    });

    return NextResponse.json({ client }, { status: 201 });
  } catch (err) {
    console.error("POST /api/clients error:", err);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}
