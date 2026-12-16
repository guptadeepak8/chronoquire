import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { calculateEarnedCents, getEffectiveDurationSeconds } from "@/lib/money";
import { isInvoiceOverdue } from "@/lib/invoice-helpers";

function formatLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export async function GET() {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const [entries30d, allUninvoiced, invoices, projects] = await Promise.all([
      prisma.timeEntry.findMany({
        where: {
          userId: user.id,
          startTime: { gte: thirtyDaysAgo },
        },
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
          invoice: { select: { id: true, invoiceNumber: true, status: true } },
        },
      }),
      prisma.timeEntry.findMany({
        where: {
          userId: user.id,
          billable: true,
          invoiceId: null,
          endTime: { not: null },
        },
        select: {
          id: true,
          startTime: true,
          endTime: true,
          durationSeconds: true,
          hourlyRateCentsSnapshot: true,
          project: {
            select: {
              id: true,
              client: { select: { id: true, name: true, company: true, currency: true } },
            },
          },
        },
      }),
      prisma.invoice.findMany({
        where: { userId: user.id },
        select: {
          id: true,
          status: true,
          currency: true,
          dueDate: true,
          totalCents: true,
          paidAt: true,
        },
      }),
      prisma.project.findMany({
        where: { userId: user.id, status: "ACTIVE" },
        orderBy: { updatedAt: "desc" },
        take: 6,
        include: {
          client: { select: { id: true, name: true, company: true, currency: true } },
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
      }),
    ]);

    const dailyMap = new Map<
      string,
      {
        date: string;
        label: string;
        billableSeconds: number;
        nonBillableSeconds: number;
        earnedCents: number;
      }
    >();

    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const key = formatLocalDayKey(d);
      dailyMap.set(key, {
        date: key,
        label: formatDayLabel(d),
        billableSeconds: 0,
        nonBillableSeconds: 0,
        earnedCents: 0,
      });
    }

    let hours30dSeconds = 0;
    const earned30dByCurrency: Record<string, number> = {};

    const projectTotals = new Map<
      string,
      {
        projectId: string;
        projectName: string;
        code: string | null;
        clientName: string;
        currency: string;
        hourlyRateCents: number;
        totalSeconds: number;
        earnedCents: number;
        uninvoicedCents: number;
      }
    >();

    for (const entry of entries30d) {
      const cur = entry.project.client.currency || "USD";
      const secs = getEffectiveDurationSeconds(entry);
      const earned = entry.billable
        ? calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot)
        : 0;

      hours30dSeconds += secs;
      if (earned > 0) {
        earned30dByCurrency[cur] = (earned30dByCurrency[cur] ?? 0) + earned;
      }

      const dayKey = formatLocalDayKey(entry.startTime);
      const bucket = dailyMap.get(dayKey);
      if (bucket) {
        if (entry.billable) {
          bucket.billableSeconds += secs;
          bucket.earnedCents += earned;
        } else {
          bucket.nonBillableSeconds += secs;
        }
      }

      const pKey = entry.project.id;
      const pAgg = projectTotals.get(pKey) ?? {
        projectId: entry.project.id,
        projectName: entry.project.name,
        code: entry.project.code,
        clientName: entry.project.client.company || entry.project.client.name,
        currency: cur,
        hourlyRateCents: entry.project.hourlyRateCents,
        totalSeconds: 0,
        earnedCents: 0,
        uninvoicedCents: 0,
      };
      pAgg.totalSeconds += secs;
      pAgg.earnedCents += earned;
      if (entry.endTime && entry.billable && !entry.invoiceId) {
        pAgg.uninvoicedCents += earned;
      }
      projectTotals.set(pKey, pAgg);
    }

    const uninvoicedByCurrency: Record<string, number> = {};
    let uninvoicedSeconds = 0;
    const uninvoicedByClientMap = new Map<
      string,
      {
        clientId: string;
        clientName: string;
        currency: string;
        entryCount: number;
        totalSeconds: number;
        totalCents: number;
      }
    >();

    for (const entry of allUninvoiced) {
      const cur = entry.project.client.currency || "USD";
      const secs = getEffectiveDurationSeconds(entry);
      const cents = calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot);
      uninvoicedSeconds += secs;
      uninvoicedByCurrency[cur] = (uninvoicedByCurrency[cur] ?? 0) + cents;

      const c = entry.project.client;
      const cAgg = uninvoicedByClientMap.get(c.id) ?? {
        clientId: c.id,
        clientName: c.company || c.name,
        currency: cur,
        entryCount: 0,
        totalSeconds: 0,
        totalCents: 0,
      };
      cAgg.entryCount += 1;
      cAgg.totalSeconds += secs;
      cAgg.totalCents += cents;
      uninvoicedByClientMap.set(c.id, cAgg);
    }

    const outstandingSentByCurrency: Record<string, number> = {};
    let outstandingSentCount = 0;
    let overdueCount = 0;
    const paid30dByCurrency: Record<string, number> = {};

    for (const inv of invoices) {
      const cur = inv.currency || "USD";
      if (inv.status === "SENT") {
        outstandingSentByCurrency[cur] = (outstandingSentByCurrency[cur] ?? 0) + inv.totalCents;
        outstandingSentCount += 1;
        if (isInvoiceOverdue(inv.status, inv.dueDate)) {
          overdueCount += 1;
        }
      } else if (inv.status === "PAID" && inv.paidAt && inv.paidAt >= thirtyDaysAgo) {
        paid30dByCurrency[cur] = (paid30dByCurrency[cur] ?? 0) + inv.totalCents;
      }
    }

    const dailyHours = Array.from(dailyMap.values()).map((d) => ({
      date: d.date,
      label: d.label,
      billableHours: Number((d.billableSeconds / 3600).toFixed(2)),
      nonBillableHours: Number((d.nonBillableSeconds / 3600).toFixed(2)),
      totalHours: Number(((d.billableSeconds + d.nonBillableSeconds) / 3600).toFixed(2)),
      earnedCents: d.earnedCents,
    }));

    const earningsByProject = Array.from(projectTotals.values())
      .sort((a, b) => b.earnedCents - a.earnedCents)
      .slice(0, 6)
      .map((p) => ({
        ...p,
        hours: Number((p.totalSeconds / 3600).toFixed(2)),
        invoicedCents: Math.max(0, p.earnedCents - p.uninvoicedCents),
      }));

    const uninvoicedByClient = Array.from(uninvoicedByClientMap.values()).sort(
      (a, b) => b.totalCents - a.totalCents
    );

    const recentEntries = entries30d.slice(0, 8).map((entry) => {
      const secs = getEffectiveDurationSeconds(entry);
      const earnedCents = entry.billable
        ? calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot)
        : 0;
      return {
        id: entry.id,
        projectId: entry.projectId,
        projectName: entry.project.name,
        clientName: entry.project.client.company || entry.project.client.name,
        currency: entry.project.client.currency || "USD",
        description: entry.description,
        startTime: entry.startTime,
        endTime: entry.endTime,
        durationSeconds: secs,
        hourlyRateCentsSnapshot: entry.hourlyRateCentsSnapshot,
        billable: entry.billable,
        earnedCents,
        invoiceNumber: entry.invoice?.invoiceNumber ?? null,
        isRunning: entry.endTime === null,
      };
    });

    return NextResponse.json({
      kpis: {
        hours30dSeconds,
        earned30dByCurrency,
        uninvoicedByCurrency,
        uninvoicedSeconds,
        uninvoicedCount: allUninvoiced.length,
        outstandingSentByCurrency,
        outstandingSentCount,
        overdueCount,
        paid30dByCurrency,
      },
      dailyHours,
      earningsByProject,
      uninvoicedByClient,
      recentEntries,
      activeProjects: projects.map((p) => {
        let totalSeconds = 0;
        let monthlySeconds = 0;
        let uninvoicedCents = 0;
        for (const entry of p.timeEntries) {
          const secs = getEffectiveDurationSeconds(entry);
          totalSeconds += secs;
          if (entry.startTime >= startOfMonth) {
            monthlySeconds += secs;
          }
          if (entry.endTime && entry.billable && !entry.invoiceId) {
            uninvoicedCents += calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot);
          }
        }
        return {
          id: p.id,
          name: p.name,
          code: p.code,
          hourlyRateCents: p.hourlyRateCents,
          budgetHours: p.budgetHours,
          budgetPeriod: p.budgetPeriod,
          totalSeconds,
          monthlySeconds,
          uninvoicedCents,
          currency: p.client.currency || "USD",
          clientName: p.client.company || p.client.name,
        };
      }),
    });
  } catch (err) {
    console.error("GET /api/dashboard error:", err);
    return NextResponse.json({ error: "Failed to load dashboard data" }, { status: 500 });
  }
}
