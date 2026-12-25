"use client";

import { useState } from "react";
import { Lock, Sparkles } from "lucide-react";
import {
  calculateEarnedCents,
  formatCurrency,
  formatRate,
} from "@/lib/money";

const RATE_OPTIONS_CENTS = [12500, 14000, 16000, 18500] as const;
const DEFAULT_RATE_CENTS = 12500;
const LOCKED_Q3_RATE_CENTS = 11000;

interface HistoricalRow {
  id: string;
  invoiceNumber: string;
  description: string;
  durationSeconds: number;
  hoursLabel: string;
  rateCents: number;
}

interface LiveRow {
  id: string;
  description: string;
  durationSeconds: number;
  hoursLabel: string;
}

const Q3_LOCKED_ROWS: HistoricalRow[] = [
  {
    id: "q3-1",
    invoiceNumber: "INV-2026-002",
    description: "Multi-step intake validation",
    durationSeconds: 13500, // 3.75h -> $412.50 at $110/hr
    hoursLabel: "3.75h",
    rateCents: LOCKED_Q3_RATE_CENTS,
  },
  {
    id: "q3-2",
    invoiceNumber: "INV-2026-002",
    description: "Insurance card OCR parser",
    durationSeconds: 10800, // 3.00h -> $330.00 at $110/hr
    hoursLabel: "3.00h",
    rateCents: LOCKED_Q3_RATE_CENTS,
  },
];

const Q4_LIVE_ROWS: LiveRow[] = [
  {
    id: "q4-1",
    description: "Clinic scheduling conflict detection",
    durationSeconds: 11700, // 3.25h
    hoursLabel: "3.25h",
  },
  {
    id: "q4-2",
    description: "HIPAA audit log export & QA",
    durationSeconds: 8700, // 2h 25m (exercises exact BigInt half-up rounding)
    hoursLabel: "2.42h",
  },
];

export function RateSnapshotSection() {
  const [selectedRateCents, setSelectedRateCents] =
    useState<number>(DEFAULT_RATE_CENTS);

  const q3TotalCents = Q3_LOCKED_ROWS.reduce(
    (sum, row) =>
      sum + calculateEarnedCents(row.durationSeconds, row.rateCents),
    0
  );

  const q4BaselineTotalCents = Q4_LIVE_ROWS.reduce(
    (sum, row) =>
      sum + calculateEarnedCents(row.durationSeconds, DEFAULT_RATE_CENTS),
    0
  );

  const q4TotalCents = Q4_LIVE_ROWS.reduce(
    (sum, row) =>
      sum + calculateEarnedCents(row.durationSeconds, selectedRateCents),
    0
  );

  const raiseDeltaCents = q4TotalCents - q4BaselineTotalCents;
  const isRaised = selectedRateCents > DEFAULT_RATE_CENTS;

  return (
    <section
      id="rates"
      className="border-y border-[#E7E2D8] bg-[#FFFFFF]"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Left Column (5 cols): Editorial Copy + Interactive Rate Raise Control */}
        <div className="lg:col-span-5">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.14em] text-[#7C776E] uppercase">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full bg-[#B45309]"
              aria-hidden="true"
            />
            IMMUTABLE RATE SNAPSHOTS
          </div>

          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl sm:leading-[1.1]">
            Raise your rate without{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-[#111110]">
              corrupting
            </span>{" "}
            past invoices.
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[#4B4843]">
            Every session captures its hourly rate snapshot at start time and
            computes earnings in integer cents with exact{" "}
            <code className="rounded border border-[#E7E2D8] bg-[#FBF9F5] px-1.5 py-0.5 font-mono text-[13px] text-[#111110]">
              BigInt
            </code>{" "}
            half-up rounding. Once a session is invoiced, it locks automatically
            so raising rates never mutates historical totals.
          </p>

          {/* Interactive Rate Raise Simulator Control */}
          <div className="mt-7 rounded-xl border border-[#E7E2D8] bg-[#FBF9F5] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#111110]">
                Simulate raising Kestrel Health&apos;s project rate:
              </span>
              {isRaised ? (
                <span className="rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#B45309] tabular-nums">
                  +{formatCurrency(raiseDeltaCents, "USD")} Q4
                </span>
              ) : (
                <span className="font-mono text-[11px] text-[#7C776E]">
                  Current rate
                </span>
              )}
            </div>

            <div
              className="mt-3 grid grid-cols-4 gap-1.5"
              role="group"
              aria-label="Simulate project hourly rate"
            >
              {RATE_OPTIONS_CENTS.map((rateCents) => {
                const active = selectedRateCents === rateCents;
                return (
                  <button
                    key={rateCents}
                    type="button"
                    onClick={() => setSelectedRateCents(rateCents)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-lg border px-2 py-2 font-mono text-xs font-medium transition-colors tabular-nums ${
                      active
                        ? "border-[#111110] bg-[#111110] text-[#FAF8F4] shadow-xs"
                        : "border-[#E7E2D8] bg-[#FFFFFF] text-[#4B4843] hover:border-[#DDD6C9] hover:text-[#111110]"
                    }`}
                  >
                    {formatRate(rateCents, "USD")}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2 Spec Highlights */}
          <dl className="mt-7 grid grid-cols-2 gap-5 border-t border-[#E7E2D8] pt-5 text-sm">
            <div>
              <dt className="font-mono text-[11px] font-medium tracking-[0.08em] text-[#7C776E] uppercase">
                Currency math
              </dt>
              <dd className="mt-1 font-semibold text-[#111110] tabular-nums">
                Integer cents
              </dd>
              <dd className="mt-0.5 text-xs text-[#7C776E]">
                Zero float drift
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] font-medium tracking-[0.08em] text-[#7C776E] uppercase">
                Full ownership
              </dt>
              <dd className="mt-1 font-semibold text-[#111110]">
                Filtered CSV &amp; A4 PDF
              </dd>
              <dd className="mt-0.5 text-xs text-[#7C776E]">
                Clean audit exports anytime
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Column (7 cols): Elevated Ledger Card */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-[#DDD6C9] bg-[#FFFFFF] shadow-card-warm">
            {/* Ledger Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2D8] bg-[#FBF9F5] px-5 py-3.5">
              <div>
                <div className="text-sm font-semibold text-[#111110]">
                  Patient Intake Portal — Kestrel Health
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#7C776E] tabular-nums">
                  Ledger currency: USD · 25h/mo retainer
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs font-medium transition-colors tabular-nums ${
                  isRaised
                    ? "border-[#D97706]/35 bg-[#D97706]/10 text-[#B45309]"
                    : "border-[#E7E2D8] bg-[#FFFFFF] text-[#111110]"
                }`}
              >
                Active rate: {formatRate(selectedRateCents, "USD")}
              </span>
            </div>

            {/* Ledger Rows */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E7E2D8] bg-[#FFFFFF] font-mono text-[11px] text-[#7C776E] uppercase">
                    <th className="px-5 py-2.5 font-medium">Session</th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Snapshot
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Hours
                    </th>
                    <th className="px-5 py-2.5 text-right font-medium">
                      Earned
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E2D8]">
                  {/* Locked Historical Q3 Rows */}
                  {Q3_LOCKED_ROWS.map((row) => {
                    const earnedCents = calculateEarnedCents(
                      row.durationSeconds,
                      row.rateCents
                    );
                    return (
                      <tr key={row.id} className="bg-[#FBF9F5]/75">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-[#4B4843]">
                            {row.description}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-[#7C776E] tabular-nums">
                              Q3 · {row.invoiceNumber}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#E7E2D8] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[10px] font-medium text-[#4B4843]">
                              <Lock
                                className="h-2.5 w-2.5 text-[#0D9488]"
                                aria-hidden="true"
                              />
                              Immutable snapshot
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs text-[#7C776E] tabular-nums">
                          {formatRate(row.rateCents, "USD")}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs text-[#4B4843] tabular-nums">
                          {row.hoursLabel}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-[#4B4843] tabular-nums">
                          {formatCurrency(earnedCents, "USD")}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Live / New Q4 Rows */}
                  {Q4_LIVE_ROWS.map((row) => {
                    const earnedCents = calculateEarnedCents(
                      row.durationSeconds,
                      selectedRateCents
                    );
                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors ${
                          isRaised ? "bg-[#FEF3C7]/25" : "bg-[#FFFFFF]"
                        }`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-[#111110]">
                            {row.description}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-[#7C776E] tabular-nums">
                              Q4 · Uninvoiced
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#B45309]">
                              <Sparkles
                                className="h-2.5 w-2.5"
                                aria-hidden="true"
                              />
                              New rate applies here
                            </span>
                          </div>
                        </td>
                        <td
                          className={`px-3 py-3.5 text-right font-mono text-xs font-medium tabular-nums ${
                            isRaised ? "text-[#B45309]" : "text-[#111110]"
                          }`}
                        >
                          {formatRate(selectedRateCents, "USD")}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs text-[#111110] tabular-nums">
                          {row.hoursLabel}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-[#111110] tabular-nums">
                          {formatCurrency(earnedCents, "USD")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Ledger Footer */}
            <div className="border-t border-[#E7E2D8] bg-[#F5F1E8] px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <code className="inline-flex items-center rounded-md border border-[#2C2A27] bg-[#111110] px-2.5 py-1 font-mono text-[11px] text-[#FAF8F4] tabular-nums">
                  round((secs × rateCents) / 3600)
                </code>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                  <div className="inline-flex items-center gap-1.5 text-[#4B4843]">
                    <Lock
                      className="h-3.5 w-3.5 text-[#0D9488]"
                      aria-hidden="true"
                    />
                    <span>Q3 history untouched:</span>
                    <span className="font-mono font-semibold text-[#111110] tabular-nums">
                      {formatCurrency(q3TotalCents, "USD")} locked
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-[#4B4843]">
                    <span>New Q4 uninvoiced total:</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        isRaised ? "text-[#B45309]" : "text-[#111110]"
                      }`}
                    >
                      {formatCurrency(q4TotalCents, "USD")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
