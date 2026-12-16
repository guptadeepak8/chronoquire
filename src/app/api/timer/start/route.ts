import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { timerStartSchema, formatZodError } from "@/lib/validation";

export async function POST(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = timerStartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const project = await prisma.project.findFirst({
      where: {
        id: parsed.data.projectId,
        userId: user.id,
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const running = await tx.timeEntry.findMany({
        where: { userId: user.id, endTime: null },
      });

      let stoppedId: string | null = null;
      for (const entry of running) {
        const elapsed = Math.max(
          1,
          Math.floor((now.getTime() - entry.startTime.getTime()) / 1000)
        );
        await tx.timeEntry.update({
          where: { id: entry.id },
          data: {
            endTime: now,
            durationSeconds: elapsed,
          },
        });
        stoppedId = entry.id;
      }

      const activeEntry = await tx.timeEntry.create({
        data: {
          userId: user.id,
          projectId: project.id,
          description: parsed.data.description,
          startTime: now,
          endTime: null,
          durationSeconds: null,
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

      return { activeEntry, stoppedId };
    });

    return NextResponse.json(
      {
        activeEntry: result.activeEntry,
        stoppedEntryId: result.stoppedId,
        serverNow: now.toISOString(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/timer/start error:", err);
    return NextResponse.json({ error: "Failed to start timer" }, { status: 500 });
  }
}
