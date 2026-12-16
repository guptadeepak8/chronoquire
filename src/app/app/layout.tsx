import React from "react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  TimerProvider,
  type ActiveTimerEntry,
  type TimerProjectOption,
} from "@/components/workspace/TimerContext";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  const [runningEntry, projects] = await Promise.all([
    prisma.timeEntry.findFirst({
      where: { userId: user.id, endTime: null },
      orderBy: { startTime: "desc" },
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
    }),
    prisma.project.findMany({
      where: { userId: user.id },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      include: {
        client: { select: { name: true, company: true, currency: true } },
      },
    }),
  ]);

  const initialActiveEntry: ActiveTimerEntry | null = runningEntry
    ? {
        id: runningEntry.id,
        projectId: runningEntry.projectId,
        description: runningEntry.description,
        startTime: runningEntry.startTime.toISOString(),
        hourlyRateCentsSnapshot: runningEntry.hourlyRateCentsSnapshot,
        billable: runningEntry.billable,
        project: runningEntry.project,
      }
    : null;

  const initialProjects: TimerProjectOption[] = projects.map((p) => ({
    id: p.id,
    name: p.name,
    code: p.code,
    hourlyRateCents: p.hourlyRateCents,
    currency: p.client.currency || "USD",
    clientName: p.client.company || p.client.name,
    status: p.status,
  }));

  return (
    <TimerProvider
      initialActiveEntry={initialActiveEntry}
      initialServerNow={new Date().toISOString()}
      initialProjects={initialProjects}
    >
      <WorkspaceShell user={user}>{children}</WorkspaceShell>
    </TimerProvider>
  );
}
