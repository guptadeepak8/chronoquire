import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { timeEntryCreateSchema, formatZodError } from "@/lib/validation";
import { buildTimeEntryFilter } from "@/lib/time-entry-query";
import { calculateEarnedCents, getEffectiveDurationSeconds } from "@/lib/money";

export async function GET(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const built = buildTimeEntryFilter(user.id, searchParams);
    if (built.error || !built.where) {
      return NextResponse.json({ error: built.error || "Invalid query" }, { status: 400 });
    }

    const entries = await prisma.timeEntry.findMany({
      where: built.where,
      orderBy: { startTime: "desc" },
      take: built.limit,
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
            hourlyRateCents: true,
            client: {
              select: {
                id: true,
                name: true,
                company: true,
                currency: true,
              },
            },
          },
        },
        invoice: {
          select: {
            id: true,
            invoiceNumber: true,
            status: true,
          },
        },
      },
    });

    let totalDurationSeconds = 0;
    let billableDurationSeconds = 0;
    const earnedByCurrency: Record<string, number> = {};
    const uninvoicedByCurrency: Record<string, number> = {};

    const mapped = entries.map((entry) => {
      const currency = entry.project.client.currency || "USD";
      const durationSeconds = getEffectiveDurationSeconds(entry);
      const earnedCents = entry.billable
        ? calculateEarnedCents(durationSeconds, entry.hourlyRateCentsSnapshot)
        : 0;

      totalDurationSeconds += durationSeconds;
      if (entry.billable) {
        billableDurationSeconds += durationSeconds;
        earnedByCurrency[currency] = (earnedByCurrency[currency] ?? 0) + earnedCents;
        if (entry.endTime && !entry.invoiceId) {
          uninvoicedByCurrency[currency] = (uninvoicedByCurrency[currency] ?? 0) + earnedCents;
        }
      }

      return {
        id: entry.id,
        projectId: entry.projectId,
        projectName: entry.project.name,
        projectCode: entry.project.code,
        currentProjectRateCents: entry.project.hourlyRateCents,
        clientId: entry.project.client.id,
        clientName: entry.project.client.company || entry.project.client.name,
        currency,
        description: entry.description,
        startTime: entry.startTime,
        endTime: entry.endTime,
        durationSeconds,
        hourlyRateCentsSnapshot: entry.hourlyRateCentsSnapshot,
        billable: entry.billable,
        earnedCents,
        invoiceId: entry.invoiceId,
        invoiceNumber: entry.invoice?.invoiceNumber ?? null,
        invoiceStatus: entry.invoice?.status ?? null,
        isRunning: entry.endTime === null,
      };
    });

    return NextResponse.json({
      entries: mapped,
      summary: {
        count: mapped.length,
        totalDurationSeconds,
        billableDurationSeconds,
        earnedByCurrency,
        uninvoicedByCurrency,
      },
    });
  } catch (err) {
    console.error("GET /api/time-entries error:", err);
    return NextResponse.json({ error: "Failed to load time entries" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = timeEntryCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const project = await prisma.project.findFirst({
      where: { id: parsed.data.projectId, userId: user.id },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const startTime = new Date(parsed.data.startTime);
    const endTime = new Date(parsed.data.endTime);
    const durationSeconds = Math.max(
      1,
      Math.floor((endTime.getTime() - startTime.getTime()) / 1000)
    );

    const entry = await prisma.timeEntry.create({
      data: {
        userId: user.id,
        projectId: project.id,
        description: parsed.data.description,
        startTime,
        endTime,
        durationSeconds,
        hourlyRateCentsSnapshot: project.hourlyRateCents,
        billable: parsed.data.billable,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
            hourlyRateCents: true,
            client: { select: { id: true, name: true, company: true, currency: true } },
          },
        },
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("POST /api/time-entries error:", err);
    return NextResponse.json({ error: "Failed to create time entry" }, { status: 500 });
  }
}
