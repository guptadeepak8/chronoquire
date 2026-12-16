import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { calculateEarnedCents, getEffectiveDurationSeconds } from "@/lib/money";

export async function GET(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get("clientId");
    if (!clientId) {
      return NextResponse.json({ error: "clientId is required" }, { status: 400 });
    }

    const client = await prisma.client.findFirst({
      where: { id: clientId, userId: user.id },
      select: { id: true, name: true, company: true, email: true, notes: true, currency: true },
    });
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const entries = await prisma.timeEntry.findMany({
      where: {
        userId: user.id,
        billable: true,
        invoiceId: null,
        endTime: { not: null },
        project: { clientId: client.id },
      },
      orderBy: { startTime: "asc" },
      include: {
        project: {
          select: { id: true, name: true, code: true },
        },
      },
    });

    const mapped = entries.map((entry) => {
      const durationSeconds = getEffectiveDurationSeconds(entry);
      const earnedCents = calculateEarnedCents(durationSeconds, entry.hourlyRateCentsSnapshot);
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
        earnedCents,
      };
    });

    return NextResponse.json({ client, entries: mapped });
  } catch (err) {
    console.error("GET /api/invoices/uninvoiced error:", err);
    return NextResponse.json({ error: "Failed to load uninvoiced entries" }, { status: 500 });
  }
}
