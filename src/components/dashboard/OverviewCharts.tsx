"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/money";

export interface DailyHoursPoint {
  date: string;
  label: string;
  billableHours: number;
  nonBillableHours: number;
  totalHours: number;
  earnedCents: number;
}

export interface ProjectEarningsPoint {
  projectId: string;
  projectName: string;
  code: string | null;
  clientName: string;
  currency?: string;
  hourlyRateCents: number;
  hours: number;
  earnedCents: number;
  uninvoicedCents: number;
  invoicedCents: number;
}

export default function OverviewCharts({
  dailyHours,
  earningsByProject,
}: {
  dailyHours: DailyHoursPoint[];
  earningsByProject: ProjectEarningsPoint[];
}) {
  const [dailyMetric, setDailyMetric] = useState<"hours" | "earned">("hours");

  const dailyChartData = dailyHours.map((d) => ({
    ...d,
    earnedDollars: Number((d.earnedCents / 100).toFixed(2)),
  }));

  const projectChartData = earningsByProject.map((p) => ({
    name: p.code || (p.projectName.length > 16 ? `${p.projectName.slice(0, 15)}…` : p.projectName),
    fullName: p.projectName,
    clientName: p.clientName,
    currency: p.currency || "USD",
    invoicedDollars: Number((p.invoicedCents / 100).toFixed(2)),
    uninvoicedDollars: Number((p.uninvoicedCents / 100).toFixed(2)),
    earnedCents: p.earnedCents,
    uninvoicedCents: p.uninvoicedCents,
    hours: p.hours,
  }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Daily Activity (14d) with interactive Hours / Earned toggle */}
      <section className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#18181B]">
              {dailyMetric === "hours" ? "Daily hours" : "Daily earned"}
            </h2>
            <p className="text-xs text-[#71717A]">Last 14 days</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-md border border-[#D4D4D8] bg-[#FAFAFA] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setDailyMetric("hours")}
                className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dailyMetric === "hours"
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                Hours
              </button>
              <button
                type="button"
                onClick={() => setDailyMetric("earned")}
                className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  dailyMetric === "earned"
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                Earned
              </button>
            </div>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyChartData} margin={{ top: 4, right: 6, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#E4E4E7" strokeDasharray="2 2" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "#52525B" }}
                axisLine={{ stroke: "#E4E4E7" }}
                tickLine={false}
                interval={1}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#52525B" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => (dailyMetric === "hours" ? `${v}h` : `$${v}`)}
              />
              <Tooltip
                cursor={{ fill: "#F4F4F5" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload as DailyHoursPoint;
                  return (
                    <div className="rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm">
                      <div className="font-semibold text-[#18181B]">{point.label}</div>
                      <div className="mt-1 space-y-0.5 text-xs text-[#52525B] tabular-nums">
                        <div>Billable: {point.billableHours.toFixed(2)}h</div>
                        {point.nonBillableHours > 0 && (
                          <div>Non-billable: {point.nonBillableHours.toFixed(2)}h</div>
                        )}
                        <div className="pt-0.5 text-sm font-semibold text-[#18181B]">
                          {formatCurrency(point.earnedCents)}
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              {dailyMetric === "hours" ? (
                <>
                  <Bar dataKey="billableHours" stackId="hours" fill="#18181B" radius={[2, 2, 0, 0]} />
                  <Bar
                    dataKey="nonBillableHours"
                    stackId="hours"
                    fill="#A1A1AA"
                    radius={[2, 2, 0, 0]}
                  />
                </>
              ) : (
                <Bar dataKey="earnedDollars" fill="#18181B" radius={[2, 2, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Earnings per Project (30d) */}
      <section className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#18181B]">Earnings by project</h2>
            <p className="text-xs text-[#71717A]">Last 30 days</p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[#18181B]" />
              Invoiced
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 bg-[#A1A1AA]" />
              Uninvoiced
            </span>
          </div>
        </div>

        {projectChartData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-[#71717A]">
            No billable sessions logged in the last 30 days.
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={projectChartData}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 10, bottom: 0 }}
              >
                <CartesianGrid horizontal={false} stroke="#E4E4E7" strokeDasharray="2 2" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: "#52525B" }}
                  axisLine={{ stroke: "#E4E4E7" }}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={94}
                  tick={{ fontSize: 12, fill: "#3F3F46" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#F4F4F5" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as (typeof projectChartData)[number];
                    return (
                      <div className="rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm">
                        <div className="font-semibold text-[#18181B]">{row.fullName}</div>
                        <div className="text-xs text-[#71717A]">{row.clientName}</div>
                        <div className="mt-1.5 space-y-0.5 text-xs text-[#52525B] tabular-nums">
                          <div>Hours: {row.hours.toFixed(2)}h</div>
                          <div>Uninvoiced: {formatCurrency(row.uninvoicedCents, row.currency)}</div>
                          <div className="pt-0.5 text-sm font-semibold text-[#18181B]">
                            Total: {formatCurrency(row.earnedCents, row.currency)}
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="invoicedDollars" stackId="rev" fill="#18181B" barSize={18} />
                <Bar
                  dataKey="uninvoicedDollars"
                  stackId="rev"
                  fill="#A1A1AA"
                  barSize={18}
                  radius={[0, 2, 2, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
