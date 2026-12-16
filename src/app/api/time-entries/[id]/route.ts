import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { timeEntryUpdateSchema, formatZodError } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { id } = await context.params;
    const existing = await prisma.timeEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Time entry not found" }, { status: 404 });
    }

    if (existing.invoiceId) {
      return NextResponse.json(
        { error: "Invoiced time entries are locked to preserve billing records" },
        { status: 409 }
      );
    }

    if (!existing.endTime) {
      return NextResponse.json(
        { error: "Stop the running timer before editing this entry" },
        { status: 409 }
      );
    }

    const body = await request.json();
    const parsed = timeEntryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    let nextRateSnapshot = existing.hourlyRateCentsSnapshot;
    if (parsed.data.projectId && parsed.data.projectId !== existing.projectId) {
      const targetProject = await prisma.project.findFirst({
        where: { id: parsed.data.projectId, userId: user.id },
      });
      if (!targetProject) {
        return NextResponse.json({ error: "Project not found" }, { status: 404 });
      }
      nextRateSnapshot = targetProject.hourlyRateCents;
    }

    const nextStart = parsed.data.startTime ? new Date(parsed.data.startTime) : existing.startTime;
    let nextEnd = parsed.data.endTime ? new Date(parsed.data.endTime) : existing.endTime;
    let nextDuration = existing.durationSeconds ?? 0;

    if (parsed.data.durationSeconds !== undefined && !parsed.data.endTime) {
      nextDuration = parsed.data.durationSeconds;
      nextEnd = new Date(nextStart.getTime() + nextDuration * 1000);
    } else if (parsed.data.startTime || parsed.data.endTime) {
      if (nextEnd.getTime() <= nextStart.getTime()) {
        return NextResponse.json(
          { error: "End time must be after start time" },
          { status: 400 }
        );
      }
      nextDuration = Math.max(
        1,
        Math.floor((nextEnd.getTime() - nextStart.getTime()) / 1000)
      );
    }

    const updated = await prisma.timeEntry.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.projectId !== undefined ? { projectId: parsed.data.projectId } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.billable !== undefined ? { billable: parsed.data.billable } : {}),
        startTime: nextStart,
        endTime: nextEnd,
        durationSeconds: nextDuration,
        hourlyRateCentsSnapshot: nextRateSnapshot,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            code: true,
            hourlyRateCents: true,
            client: { select: { id: true, name: true, company: true } },
          },
        },
      },
    });

    return NextResponse.json({ entry: updated });
  } catch (err) {
    console.error("PATCH /api/time-entries/[id] error:", err);
    return NextResponse.json({ error: "Failed to update time entry" }, { status: 500 });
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
    const existing = await prisma.timeEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Time entry not found" }, { status: 404 });
    }

    if (existing.invoiceId) {
      return NextResponse.json(
        { error: "Invoiced time entries cannot be deleted" },
        { status: 409 }
      );
    }

    await prisma.timeEntry.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/time-entries/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete time entry" }, { status: 500 });
  }
}
