import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { timerStopSchema, formatZodError } from "@/lib/validation";

export async function POST(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    let descriptionOverride: string | undefined;
    let trimSeconds = 0;

    try {
      const text = await request.text();
      if (text.trim()) {
        const parsed = timerStopSchema.safeParse(JSON.parse(text));
        if (!parsed.success) {
          return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
        }
        descriptionOverride = parsed.data.description;
        trimSeconds = parsed.data.trimSeconds ?? 0;
      }
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const active = await prisma.timeEntry.findFirst({
      where: { userId: user.id, endTime: null },
      orderBy: { startTime: "desc" },
    });

    if (!active) {
      return NextResponse.json({ error: "No active timer running" }, { status: 404 });
    }

    const now = new Date();
    const rawElapsed = Math.max(
      1,
      Math.floor((now.getTime() - active.startTime.getTime()) / 1000)
    );
    const effectiveTrim = Math.min(Math.max(0, trimSeconds), Math.max(0, rawElapsed - 1));
    const durationSeconds = Math.max(1, rawElapsed - effectiveTrim);
    const endTime = new Date(active.startTime.getTime() + durationSeconds * 1000);

    const stopped = await prisma.timeEntry.update({
      where: { id: active.id },
      data: {
        endTime,
        durationSeconds,
        ...(descriptionOverride !== undefined ? { description: descriptionOverride } : {}),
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
      entry: stopped,
      serverNow: now.toISOString(),
    });
  } catch (err) {
    console.error("POST /api/timer/stop error:", err);
    return NextResponse.json({ error: "Failed to stop timer" }, { status: 500 });
  }
}
