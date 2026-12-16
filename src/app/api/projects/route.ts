import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { projectCreateSchema, formatZodError } from "@/lib/validation";
import { calculateEarnedCents, getEffectiveDurationSeconds } from "@/lib/money";

export async function GET() {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const projects = await prisma.project.findMany({
      where: { userId: user.id },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: {
        client: {
          select: {
            id: true,
            name: true,
            company: true,
            currency: true,
          },
        },
        timeEntries: {
          select: {
            id: true,
            startTime: true,
            endTime: true,
            durationSeconds: true,
            hourlyRateCentsSnapshot: true,
            billable: true,
            invoiceId: true,
          },
        },
      },
    });

    const data = projects.map((project) => {
      let totalSeconds = 0;
      let monthlySeconds = 0;
      let billableSeconds = 0;
      let totalEarnedCents = 0;
      let uninvoicedSeconds = 0;
      let uninvoicedCents = 0;
      let isRunning = false;

      for (const entry of project.timeEntries) {
        if (!entry.endTime) {
          isRunning = true;
        }
        const secs = getEffectiveDurationSeconds(entry);
        totalSeconds += secs;
        if (entry.startTime >= startOfMonth) {
          monthlySeconds += secs;
        }
        if (entry.billable) {
          billableSeconds += secs;
          const earned = calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot);
          totalEarnedCents += earned;
          if (entry.endTime && !entry.invoiceId) {
            uninvoicedSeconds += secs;
            uninvoicedCents += earned;
          }
        }
      }

      return {
        id: project.id,
        clientId: project.clientId,
        clientName: project.client.company || project.client.name,
        clientContact: project.client.name,
        currency: project.client.currency,
        name: project.name,
        code: project.code,
        hourlyRateCents: project.hourlyRateCents,
        budgetHours: project.budgetHours,
        budgetPeriod: project.budgetPeriod,
        status: project.status,
        createdAt: project.createdAt,
        entryCount: project.timeEntries.length,
        totalSeconds,
        monthlySeconds,
        billableSeconds,
        totalEarnedCents,
        uninvoicedSeconds,
        uninvoicedCents,
        isRunning,
      };
    });

    return NextResponse.json({ projects: data });
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return NextResponse.json({ error: "Failed to load projects" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = projectCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const client = await prisma.client.findFirst({
      where: { id: parsed.data.clientId, userId: user.id },
    });
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const project = await prisma.project.create({
      data: {
        userId: user.id,
        clientId: client.id,
        name: parsed.data.name,
        code: parsed.data.code || null,
        hourlyRateCents: parsed.data.hourlyRateCents,
        budgetHours: parsed.data.budgetHours ?? null,
        budgetPeriod: parsed.data.budgetPeriod ?? "TOTAL",
        status: parsed.data.status ?? "ACTIVE",
      },
      include: {
        client: { select: { id: true, name: true, company: true, currency: true } },
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}
