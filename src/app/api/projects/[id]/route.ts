import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { projectUpdateSchema, formatZodError } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { id } = await context.params;
    const existing = await prisma.project.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = projectUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    if (parsed.data.clientId && parsed.data.clientId !== existing.clientId) {
      const client = await prisma.client.findFirst({
        where: { id: parsed.data.clientId, userId: user.id },
      });
      if (!client) {
        return NextResponse.json({ error: "Client not found" }, { status: 404 });
      }
    }

    // IMPORTANT: Updating Project.hourlyRateCents intentionally does NOT modify
    // TimeEntry.hourlyRateCentsSnapshot on existing entries so historical records stay immutable.
    const project = await prisma.project.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.clientId !== undefined ? { clientId: parsed.data.clientId } : {}),
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.code !== undefined ? { code: parsed.data.code || null } : {}),
        ...(parsed.data.hourlyRateCents !== undefined
          ? { hourlyRateCents: parsed.data.hourlyRateCents }
          : {}),
        ...(parsed.data.budgetHours !== undefined ? { budgetHours: parsed.data.budgetHours } : {}),
        ...(parsed.data.budgetPeriod !== undefined ? { budgetPeriod: parsed.data.budgetPeriod } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      },
      include: {
        client: { select: { id: true, name: true, company: true, currency: true } },
      },
    });

    return NextResponse.json({ project });
  } catch (err) {
    console.error("PATCH /api/projects/[id] error:", err);
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 });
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
    const existing = await prisma.project.findFirst({
      where: { id, userId: user.id },
      include: {
        timeEntries: {
          where: { invoiceId: { not: null } },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (existing.timeEntries.length > 0) {
      return NextResponse.json(
        { error: "Projects with invoiced entries cannot be deleted. Archive the project instead." },
        { status: 409 }
      );
    }

    await prisma.project.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/projects/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete project" }, { status: 500 });
  }
}
