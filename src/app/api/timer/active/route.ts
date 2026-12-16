import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { timerUpdateSchema, formatZodError } from "@/lib/validation";

export async function GET() {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const activeEntry = await prisma.timeEntry.findFirst({
      where: {
        userId: user.id,
        endTime: null,
      },
      orderBy: { startTime: "desc" },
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
      },
    });

    return NextResponse.json({
      activeEntry,
      serverNow: new Date().toISOString(),
    });
  } catch (err) {
    console.error("GET /api/timer/active error:", err);
    return NextResponse.json({ error: "Failed to fetch active timer" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = timerUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const active = await prisma.timeEntry.findFirst({
      where: { userId: user.id, endTime: null },
      orderBy: { startTime: "desc" },
    });

    if (!active) {
      return NextResponse.json({ error: "No active timer running" }, { status: 404 });
    }

    let rateSnapshotUpdate: number | undefined;
    if (parsed.data.projectId && parsed.data.projectId !== active.projectId) {
      const targetProject = await prisma.project.findFirst({
        where: { id: parsed.data.projectId, userId: user.id },
      });
      if (!targetProject) {
        return NextResponse.json({ error: "Project not found" }, { status: 404 });
      }
      rateSnapshotUpdate = targetProject.hourlyRateCents;
    }

    // Idle trim while continuing: shift startTime forward cleanly without passing now
    let nextStartTime: Date | undefined;
    if (parsed.data.trimSeconds && parsed.data.trimSeconds > 0) {
      const nowMs = Date.now();
      const candidateMs = active.startTime.getTime() + parsed.data.trimSeconds * 1000;
      nextStartTime = new Date(Math.min(candidateMs, nowMs - 1000));
    }

    const updated = await prisma.timeEntry.update({
      where: { id: active.id },
      data: {
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.billable !== undefined ? { billable: parsed.data.billable } : {}),
        ...(parsed.data.projectId !== undefined ? { projectId: parsed.data.projectId } : {}),
        ...(rateSnapshotUpdate !== undefined
          ? { hourlyRateCentsSnapshot: rateSnapshotUpdate }
          : {}),
        ...(nextStartTime ? { startTime: nextStartTime } : {}),
      },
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
      },
    });

    return NextResponse.json({
      activeEntry: updated,
      serverNow: new Date().toISOString(),
    });
  } catch (err) {
    console.error("PATCH /api/timer/active error:", err);
    return NextResponse.json({ error: "Failed to update active timer" }, { status: 500 });
  }
}
