"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTimer } from "@/components/workspace/TimerContext";
import {
  calculateEarnedCents,
  formatCurrency,
  formatCurrencyTotals,
  formatDecimalHours,
  formatDurationCompact,
  formatRate,
  formatTimer,
} from "@/lib/money";
import type { DailyHoursPoint, ProjectEarningsPoint } from "./OverviewCharts";

const OverviewCharts = dynamic(() => import("./OverviewCharts"), {
  ssr: false,
  loading: () => (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="h-[340px] rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6">
        <div className="text-sm text-[#71717A]">Loading daily activity...</div>
      </div>
      <div className="h-[340px] rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6">
        <div className="text-sm text-[#71717A]">Loading project earnings...</div>
      </div>
    </div>
  ),
});

interface DashboardResponse {
  kpis: {
    hours30dSeconds: number;
    earned30dByCurrency: Record<string, number>;
    uninvoicedByCurrency: Record<string, number>;
    uninvoicedSeconds: number;
    uninvoicedCount: number;
    outstandingSentByCurrency: Record<string, number>;
    outstandingSentCount: number;
    overdueCount: number;
    paid30dByCurrency: Record<string, number>;
  };
  dailyHours: DailyHoursPoint[];
  earningsByProject: ProjectEarningsPoint[];
  uninvoicedByClient: {
    clientId: string;
    clientName: string;
    currency: string;
    entryCount: number;
    totalSeconds: number;
    totalCents: number;
  }[];
  recentEntries: {
    id: string;
    projectId: string;
    projectName: string;
    clientName: string;
    currency: string;
    description: string;
    startTime: string;
    endTime: string | null;
    durationSeconds: number;
    hourlyRateCentsSnapshot: number;
    billable: boolean;
    earnedCents: number;
    invoiceNumber: string | null;
    isRunning: boolean;
  }[];
  activeProjects: {
    id: string;
    name: string;
    code: string | null;
    hourlyRateCents: number;
    budgetHours: number | null;
    budgetPeriod: "TOTAL" | "MONTHLY";
    totalSeconds: number;
    monthlySeconds: number;
    uninvoicedCents: number;
    currency: string;
    clientName: string;
  }[];
}

export function OverviewClient() {
  const { activeEntry, elapsedSeconds, startTimer, stopTimer, busy, dataVersion } = useTimer();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) {
        setError("Failed to load overview metrics");
        setLoading(false);
        return;
      }
      const json: DashboardResponse = await res.json();
      setData(json);
      setError(null);
    } catch {
      setError("Network error while loading overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, dataVersion]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">Overview</h1>
        <div className="h-28 rounded-md border border-[#E4E4E7] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6 text-sm text-[#52525B]">
        {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#18181B]">
          Overview
        </h1>
        <div className="flex items-center gap-2.5">
          <Link
            href="/app/logs?new=1"
            className="inline-flex h-10 items-center rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] hover:border-[#A1A1AA] hover:bg-[#FAFAFA]"
          >
            Manual entry
          </Link>
          <Link
            href="/app/invoices?new=1"
            className="inline-flex h-10 items-center rounded-md bg-[#18181B] px-4 text-sm font-medium text-[#FAFAFA] hover:bg-[#27272A]"
          >
            New invoice
          </Link>
        </div>
      </div>

      {/* Cohesive Segmented Ledger Metric Strip */}
      <section className="grid grid-cols-1 divide-y divide-[#E4E4E7] overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0">
          <div className="text-xs font-medium text-[#52525B] uppercase tracking-wider">
            Hours (30d)
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-[#18181B] tabular-nums">
            {formatDecimalHours(data.kpis.hours30dSeconds)}h
          </div>
          <div className="mt-1.5 text-sm text-[#71717A] tabular-nums">
            {formatDurationCompact(data.kpis.hours30dSeconds)} logged
          </div>
        </div>

        <div className="p-5 sm:border-b lg:border-b-0">
          <div className="text-xs font-medium text-[#52525B] uppercase tracking-wider">
            Earned (30d)
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-[#18181B] tabular-nums leading-snug">
            {formatCurrencyTotals(data.kpis.earned30dByCurrency)}
          </div>
          <div className="mt-1.5 text-sm text-[#71717A] tabular-nums">
            Paid: {formatCurrencyTotals(data.kpis.paid30dByCurrency)}
          </div>
        </div>

        <div className="p-5 sm:border-r lg:border-r-0">
          <div className="text-xs font-medium text-[#52525B] uppercase tracking-wider">
            Uninvoiced
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-[#18181B] tabular-nums leading-snug">
            {formatCurrencyTotals(data.kpis.uninvoicedByCurrency)}
          </div>
          <div className="mt-1.5 text-sm text-[#71717A] tabular-nums">
            {data.kpis.uninvoicedCount} sessions · {formatDecimalHours(data.kpis.uninvoicedSeconds)}h
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#52525B] uppercase tracking-wider">
            Sent invoices
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-[#18181B] tabular-nums leading-snug">
            {formatCurrencyTotals(data.kpis.outstandingSentByCurrency)}
          </div>
          <div className="mt-1.5 text-sm text-[#71717A] tabular-nums">
            {data.kpis.outstandingSentCount} awaiting
            {data.kpis.overdueCount > 0 && (
              <Link
                href="/app/invoices"
                className="ml-2 font-medium text-[#18181B] underline underline-offset-2"
              >
                {data.kpis.overdueCount} overdue
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Tactile Project Switchboard with Retainer Burn & Multi-Currency */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#18181B]">Project switchboard</h2>
            <p className="text-sm text-[#52525B]">
              Click any project to start or switch your active timer immediately.
            </p>
          </div>
          <Link
            href="/app/projects"
            className="text-sm font-medium text-[#3F3F46] hover:text-[#18181B] underline underline-offset-4"
          >
            Manage projects
          </Link>
        </div>

        {data.activeProjects.length === 0 ? (
          <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6 text-sm text-[#52525B]">
            No active projects yet.{" "}
            <Link href="/app/projects" className="font-medium text-[#18181B] underline">
              Create a project
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.activeProjects.map((project) => {
              const isRunningThis = activeEntry?.projectId === project.id;
              const liveEarned = isRunningThis
                ? calculateEarnedCents(elapsedSeconds, activeEntry.hourlyRateCentsSnapshot)
                : 0;
              const isMonthly = project.budgetPeriod === "MONTHLY";
              const trackedSecs = isMonthly ? project.monthlySeconds : project.totalSeconds;
              const trackedHours = trackedSecs / 3600;
              const budgetPct = project.budgetHours
                ? Math.min(100, Math.round((trackedHours / project.budgetHours) * 100))
                : null;
              const remainingHours = project.budgetHours
                ? project.budgetHours - trackedHours
                : null;

              return (
                <button
                  key={project.id}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    isRunningThis
                      ? void stopTimer()
                      : void startTimer(project.id, "", true)
                  }
                  className={`group flex flex-col justify-between rounded-md border p-5 text-left transition-colors cursor-pointer disabled:opacity-60 ${
                    isRunningThis
                      ? "border-[#18181B] border-t-2 border-t-[#16A34A] bg-[#18181B] text-[#FAFAFA]"
                      : "border-[#E4E4E7] bg-[#FFFFFF] text-[#18181B] hover:border-[#18181B]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold">{project.name}</div>
                      <div
                        className={`mt-0.5 text-sm ${
                          isRunningThis ? "text-[#A1A1AA]" : "text-[#52525B]"
                        }`}
                      >
                        {project.clientName}
                        {project.code ? ` · ${project.code}` : ""}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-sm font-medium tabular-nums ${
                        isRunningThis ? "text-[#FAFAFA]" : "text-[#18181B]"
                      }`}
                    >
                      {formatRate(project.hourlyRateCents, project.currency)}
                    </span>
                  </div>

                  {/* Budget / Monthly Retainer Progress Hairline */}
                  {budgetPct !== null && remainingHours !== null && (
                    <div className="mt-4">
                      <div
                        className={`mb-1.5 flex justify-between gap-2 text-xs tabular-nums ${
                          isRunningThis ? "text-[#A1A1AA]" : "text-[#71717A]"
                        }`}
                      >
                        <span>
                          {formatDecimalHours(trackedSecs)}h / {project.budgetHours}h
                          {isMonthly ? " / mo" : " cap"}
                        </span>
                        <span
                          className={
                            remainingHours < 0
                              ? isRunningThis
                                ? "font-semibold text-[#FAFAFA]"
                                : "font-semibold text-[#18181B]"
                              : ""
                          }
                        >
                          {remainingHours >= 0
                            ? `${remainingHours.toFixed(1)}h left`
                            : `${Math.abs(remainingHours).toFixed(1)}h over`}
                        </span>
                      </div>
                      <div
                        className={`h-1.5 w-full overflow-hidden ${
                          isRunningThis ? "bg-[#27272A]" : "bg-[#E4E4E7]"
                        }`}
                      >
                        <div
                          className={`h-full ${
                            isRunningThis ? "bg-[#FAFAFA]" : "bg-[#18181B]"
                          }`}
                          style={{ width: `${budgetPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Footer action strip */}
                  <div
                    className={`mt-4 flex items-center justify-between border-t pt-3.5 text-sm tabular-nums ${
                      isRunningThis ? "border-[#27272A]" : "border-[#E4E4E7]"
                    }`}
                  >
                    {isRunningThis ? (
                      <>
                        <div className="flex items-center gap-2.5 font-mono">
                          <span className="text-xs font-semibold tracking-wider text-[#22C55E] uppercase">
                            Live
                          </span>
                          <span className="font-semibold text-[#FAFAFA]">
                            {formatTimer(elapsedSeconds)}
                          </span>
                          <span className="text-xs text-[#A1A1AA]">
                            {formatCurrency(liveEarned, project.currency)}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-[#FAFAFA] underline underline-offset-4">
                          Stop
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-xs text-[#52525B]">
                          Uninvoiced:{" "}
                          <strong className="font-mono font-medium text-[#18181B]">
                            {formatCurrency(project.uninvoicedCents, project.currency)}
                          </strong>
                        </span>
                        <span className="text-xs font-medium text-[#18181B] group-hover:underline underline-offset-4">
                          Start
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recharts Visualizations (Dynamically Imported) */}
      <OverviewCharts
        dailyHours={data.dailyHours}
        earningsByProject={data.earningsByProject}
      />

      {/* Uninvoiced Balances & Recent Time Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-4">
            <h2 className="text-base font-semibold text-[#18181B]">Uninvoiced by client</h2>
            <Link href="/app/invoices" className="text-sm text-[#52525B] hover:text-[#18181B]">
              All invoices
            </Link>
          </div>
          {data.uninvoicedByClient.length === 0 ? (
            <div className="px-5 py-8 text-sm text-[#71717A]">
              All completed billable sessions have been invoiced.
            </div>
          ) : (
            <div className="divide-y divide-[#E4E4E7]">
              {data.uninvoicedByClient.map((row) => (
                <div
                  key={row.clientId}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FAFAFA]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[#18181B]">
                      {row.clientName}
                    </div>
                    <div className="text-xs text-[#71717A] tabular-nums">
                      {row.entryCount} sessions · {formatDecimalHours(row.totalSeconds)}h
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-semibold text-[#18181B] tabular-nums">
                      {formatCurrency(row.totalCents, row.currency)}
                    </span>
                    <Link
                      href={`/app/invoices?clientId=${row.clientId}`}
                      className="inline-flex h-8 items-center rounded border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-xs font-medium text-[#18181B] hover:border-[#18181B] hover:bg-[#FAFAFA]"
                    >
                      Invoice
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-4">
            <h2 className="text-base font-semibold text-[#18181B]">Recent time logs</h2>
            <Link href="/app/logs" className="text-sm text-[#52525B] hover:text-[#18181B]">
              View all logs
            </Link>
          </div>
          {data.recentEntries.length === 0 ? (
            <div className="px-5 py-8 text-sm text-[#71717A]">
              Start a timer above or add a manual entry to begin logging time.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]">
                    <th className="px-5 py-3 font-medium">Project &amp; Session</th>
                    <th className="px-3 py-3 font-medium text-right">Duration</th>
                    <th className="px-5 py-3 font-medium text-right">Earned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {data.recentEntries.slice(0, 6).map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-baseline gap-2">
                          <span className="font-medium text-[#18181B]">{entry.projectName}</span>
                          <span className="font-mono text-xs text-[#71717A] tabular-nums">
                            {formatRate(entry.hourlyRateCentsSnapshot, entry.currency)}
                          </span>
                        </div>
                        <div className="mt-0.5 max-w-sm truncate text-xs text-[#52525B]">
                          {entry.description || "Logged work session"}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-sm text-[#18181B] tabular-nums whitespace-nowrap">
                        {entry.isRunning ? (
                          <span className="border-l-2 border-[#16A34A] pl-2 text-xs font-semibold text-[#18181B] uppercase">
                            Live
                          </span>
                        ) : (
                          formatTimer(entry.durationSeconds)
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-[#18181B] tabular-nums whitespace-nowrap">
                        {entry.billable
                          ? formatCurrency(entry.earnedCents, entry.currency)
                          : "Non-billable"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
