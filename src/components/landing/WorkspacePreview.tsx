"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Lock,
  Play,
  Scissors,
  ShieldCheck,
  Square,
} from "lucide-react";
import {
  calculateEarnedCents,
  formatCurrency,
  formatCurrencyTotals,
  formatRate,
  formatTimer,
} from "@/lib/money";

interface DemoProject {
  id: string;
  code: string;
  name: string;
  client: string;
  currency: string;
  rateCents: number;
  retainerLabel: string;
  retainerPct: number;
  retainerWarningBadge?: string;
  accentColor: string;
  defaultNote: string;
}

const DEMO_PROJECTS: DemoProject[] = [
  {
    id: "ns",
    code: "NS-ROUTE",
    name: "Dispatch Routing Console",
    client: "Northstar Logistics",
    currency: "USD",
    rateCents: 14500,
    retainerLabel: "24.1h of 60h cap",
    retainerPct: 40,
    accentColor: "#0D9488",
    defaultNote: "Live route pricing verification",
  },
  {
    id: "kh",
    code: "KH-PORTAL",
    name: "Patient Intake Portal",
    client: "Kestrel Health",
    currency: "USD",
    rateCents: 12500,
    retainerLabel: "18.8h of 25h/mo retainer",
    retainerPct: 75,
    retainerWarningBadge: "6.2h left",
    accentColor: "#D97706",
    defaultNote: "HIPAA consent flow accessibility audit",
  },
  {
    id: "ba",
    code: "BA-CMS",
    name: "Portfolio CMS Rebuild",
    client: "Bramwell Architecture",
    currency: "EUR",
    rateCents: 9500,
    retainerLabel: "11.8h of 40h cap",
    retainerPct: 30,
    accentColor: "#57534E",
    defaultNote: "Editorial grid breakpoint calibration",
  },
];

type LedgerStatus = "just_logged" | "uninvoiced" | "invoiced";

interface PreviewRow {
  id: string;
  project: string;
  accentColor: string;
  note: string;
  currency: string;
  rateCents: number;
  durationSeconds: number;
  status: LedgerStatus;
  invoiceTag: string;
}

const INITIAL_ROWS: PreviewRow[] = [
  {
    id: "r1",
    project: "Dispatch Routing Console",
    accentColor: "#0D9488",
    note: "Carrier webhook signature verification",
    currency: "USD",
    rateCents: 14500,
    durationSeconds: 5700,
    status: "uninvoiced",
    invoiceTag: "Uninvoiced",
  },
  {
    id: "r2",
    project: "Portfolio CMS Rebuild",
    accentColor: "#57534E",
    note: "Typography scale refinement for mobile drawers",
    currency: "EUR",
    rateCents: 9500,
    durationSeconds: 6300,
    status: "uninvoiced",
    invoiceTag: "Uninvoiced",
  },
  {
    id: "r3",
    project: "Patient Intake Portal",
    accentColor: "#D97706",
    note: "Multi-step intake validation (prior Q3 rate)",
    currency: "USD",
    rateCents: 11000,
    durationSeconds: 13500,
    status: "invoiced",
    invoiceTag: "INV-2026-002",
  },
];

export function WorkspacePreview() {
  const [running, setRunning] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [elapsed, setElapsed] = useState(5174); // 01:26:14 deterministic initial value
  const [note, setNote] = useState(DEMO_PROJECTS[0].defaultNote);
  const [rows, setRows] = useState<PreviewRow[]>(INITIAL_ROWS);
  const [trimmedNotice, setTrimmedNotice] = useState(false);

  const nextRowIdRef = useRef(1);
  const trimTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    return () => {
      if (trimTimeoutRef.current) {
        clearTimeout(trimTimeoutRef.current);
      }
    };
  }, []);

  const activeProject = DEMO_PROJECTS[selectedIdx];
  const liveEarned = calculateEarnedCents(elapsed, activeProject.rateCents);
  const canTrimIdle = elapsed >= 900;

  const uninvoicedTotals = useMemo(() => {
    const byCurrency: Record<string, number> = {};
    for (const row of rows) {
      if (row.status === "invoiced") continue;
      const earned = calculateEarnedCents(row.durationSeconds, row.rateCents);
      byCurrency[row.currency] = (byCurrency[row.currency] ?? 0) + earned;
    }
    return formatCurrencyTotals(byCurrency, "USD");
  }, [rows]);

  function commitCurrentSession() {
    if (elapsed < 1) return;
    const id = `live-${nextRowIdRef.current}`;
    nextRowIdRef.current += 1;

    const entry: PreviewRow = {
      id,
      project: activeProject.name,
      accentColor: activeProject.accentColor,
      note: note.trim() || "Tracked work session",
      currency: activeProject.currency,
      rateCents: activeProject.rateCents,
      durationSeconds: elapsed,
      status: "just_logged",
      invoiceTag: "Just logged",
    };

    setRows((prev) => [entry, ...prev.slice(0, 5)]);
  }

  function handleSelectProject(idx: number) {
    if (idx === selectedIdx && running) {
      commitCurrentSession();
      setRunning(false);
      setElapsed(0);
      return;
    }

    if (running && elapsed > 0) {
      commitCurrentSession();
    }

    setSelectedIdx(idx);
    if (idx !== selectedIdx) {
      setNote(DEMO_PROJECTS[idx].defaultNote);
      setElapsed(0);
    }
    setRunning(true);
  }

  function handleToggleRun() {
    if (running) {
      commitCurrentSession();
      setRunning(false);
      setElapsed(0);
    } else {
      setRunning(true);
    }
  }

  function handleTrimIdle() {
    if (elapsed < 900) return;
    setElapsed((prev) => Math.max(0, prev - 900));
    setTrimmedNotice(true);
    if (trimTimeoutRef.current) {
      clearTimeout(trimTimeoutRef.current);
    }
    trimTimeoutRef.current = setTimeout(() => {
      setTrimmedNotice(false);
    }, 2500);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#DDD6C9] bg-[#FFFFFF] shadow-instrument">
      {/* Top Dark Obsidian Window Chrome & Live Instrument Bar */}
      <div className="border-b border-[#2C2A27] bg-[#111110] text-[#FAF8F4]">
        {/* Architectural Status Chrome Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#23211E] bg-[#0B0B0A]/60 px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2C2A27] ring-1 ring-inset ring-white/10" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#2C2A27] ring-1 ring-inset ring-white/10" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#2C2A27] ring-1 ring-inset ring-white/10" />
            </div>
            <span className="truncate font-mono text-[10px] font-medium tracking-[0.14em] text-[#A8A29E] uppercase sm:text-[11px]">
              Chronoquire Workspace · Live Interactive Preview
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#2C2A27] bg-[#1C1B19] px-2 py-0.5 font-mono text-[11px] font-medium text-[#FAF8F4]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: activeProject.accentColor }}
              />
              {activeProject.code}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#A8A29E]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
              <span className="hidden sm:inline">Server-backed · Survives refresh</span>
              <span className="sm:hidden">Server-backed</span>
            </span>
          </div>
        </div>

        {/* Main Live Timer Control Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            {/* Live Status Indicator */}
            <div
              className="flex shrink-0 items-center gap-2"
              aria-label={running ? "Timer running" : "Timer paused"}
            >
              <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                {running && (
                  <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#10B981]" />
                )}
                <span
                  className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                    running ? "bg-[#10B981]" : "bg-[#57534E]"
                  }`}
                />
              </span>
              <span
                className={`font-mono text-[11px] font-semibold tracking-wider uppercase ${
                  running ? "text-[#34D399]" : "text-[#A8A29E]"
                }`}
              >
                {running ? "Live" : "Paused"}
              </span>
            </div>

            {/* Editable Task Note Input */}
            <input
              type="text"
              aria-label="Preview session note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What are you working on?"
              className="h-9.5 min-w-[190px] flex-1 max-w-md rounded-lg border border-[#33302C] bg-[#1C1B19] px-3 text-sm text-[#FAF8F4] placeholder:text-[#7C776E] transition-colors focus:border-[#10B981] focus:outline-none"
            />

            {/* Idle Trim Confirmation Pill */}
            {trimmedNotice && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-2.5 py-1 font-mono text-[11px] font-medium text-[#34D399]"
              >
                <Check className="h-3 w-3" />
                Trimmed 15m idle
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Interactive Trim 15m Idle Button */}
            <button
              type="button"
              onClick={handleTrimIdle}
              disabled={!canTrimIdle}
              title={
                canTrimIdle
                  ? "Subtract 15 minutes of idle time from the active session"
                  : "Available once the running timer reaches 15:00"
              }
              className={`inline-flex h-9.5 items-center gap-1.5 rounded-lg border px-3 font-mono text-xs font-medium transition-colors ${
                canTrimIdle
                  ? "cursor-pointer border-[#33302C] bg-[#1C1B19] text-[#E7E2D8] hover:border-[#D97706]/60 hover:bg-[#23201C] hover:text-[#FBBF24]"
                  : "cursor-not-allowed border-[#252320] bg-[#161513] text-[#57534E]"
              }`}
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>Trim 15m idle</span>
            </button>

            {/* Monospace Timer & Live Earned Readout */}
            <div
              className={`flex h-9.5 items-center gap-3 rounded-lg border border-[#2C2A27] bg-[#1C1B19] px-3.5 ${
                running ? "border-l-2 border-l-[#10B981]" : "border-l-2 border-l-[#57534E]"
              }`}
            >
              <span className="font-mono text-sm font-semibold tracking-tight text-[#FAF8F4] tabular-nums">
                {formatTimer(elapsed)}
              </span>
              <span className="h-3.5 w-px bg-[#2C2A27]" aria-hidden="true" />
              <span
                className={`font-mono text-xs font-semibold tabular-nums ${
                  running ? "text-[#34D399]" : "text-[#A8A29E]"
                }`}
              >
                {formatCurrency(liveEarned, activeProject.currency)}
              </span>
            </div>

            {/* Primary Stop & Log / Resume Timer CTA */}
            <button
              type="button"
              onClick={handleToggleRun}
              className={`inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors ${
                running
                  ? "border-[#FAF8F4] bg-[#FAF8F4] text-[#111110] hover:bg-[#ECE7DD]"
                  : "border-[#10B981]/60 bg-[#0D9488] text-[#FAF8F4] hover:bg-[#0F766E]"
              }`}
            >
              {running ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  <span>Stop &amp; log</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" />
                  <span>Resume timer</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Project Switchboard Tray */}
      <div className="bg-[#F7F4EE] p-4 sm:p-6">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-[0.08em] text-[#4B4843] uppercase">
            Click any client project to switch rates &amp; currencies
          </span>
          <span className="font-mono text-[11px] text-[#7C776E]">
            Auto-logs previous session on switch
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {DEMO_PROJECTS.map((proj, idx) => {
            const isSelected = running && idx === selectedIdx;
            const isPausedSelected = !running && idx === selectedIdx;
            const isRetainerWarning = proj.retainerPct > 70;

            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => handleSelectProject(idx)}
                className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-4 text-left transition-all duration-150 ${
                  isSelected
                    ? "border-[#111110] bg-[#111110] text-[#FAF8F4] shadow-md ring-1 ring-[#10B981]/50"
                    : isPausedSelected
                      ? "border-[#111110]/50 bg-[#FFFFFF] text-[#111110] shadow-card-warm hover:border-[#111110]"
                      : "border-[#E7E2D8] bg-[#FFFFFF] text-[#111110] shadow-card-warm hover:border-[#111110]/60"
                }`}
              >
                {/* Glowing Emerald Top Accent Bar for Active Card */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0D9488] via-[#10B981] to-[#34D399] shadow-[0_0_12px_rgba(16,185,129,0.7)]"
                  />
                )}

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: proj.accentColor }}
                      />
                      <span className="truncate text-sm font-semibold tracking-tight">
                        {proj.name}
                      </span>
                    </div>
                    <div
                      className={`mt-1 text-xs ${
                        isSelected ? "text-[#A8A29E]" : "text-[#7C776E]"
                      }`}
                    >
                      {proj.client} · {proj.currency}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                      isSelected
                        ? "bg-[#1C1B19] text-[#FAF8F4] ring-1 ring-[#2C2A27]"
                        : "bg-[#F5F1E8] text-[#111110]"
                    }`}
                  >
                    {formatRate(proj.rateCents, proj.currency)}
                  </span>
                </div>

                {/* Retainer / Cap Progress Bar */}
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] tabular-nums ${
                        isSelected ? "text-[#A8A29E]" : "text-[#4B4843]"
                      }`}
                    >
                      {proj.retainerLabel}
                    </span>

                    {proj.retainerWarningBadge ? (
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                          isSelected
                            ? "border-[#D97706]/45 bg-[#D97706]/20 text-[#FBBF24]"
                            : "border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]"
                        }`}
                      >
                        {proj.retainerWarningBadge}
                      </span>
                    ) : (
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isSelected ? "text-[#7C776E]" : "text-[#7C776E]"
                        }`}
                      >
                        {proj.retainerPct}%
                      </span>
                    )}
                  </div>

                  <div
                    className={`h-1.5 w-full overflow-hidden rounded-full ${
                      isSelected ? "bg-[#2C2A27]" : "bg-[#EDE8DF]"
                    }`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isRetainerWarning
                          ? "bg-[#D97706]"
                          : isSelected
                            ? "bg-[#10B981]"
                            : "bg-[#111110]"
                      }`}
                      style={{ width: `${proj.retainerPct}%` }}
                    />
                  </div>
                </div>

                {/* Card Footer */}
                <div
                  className={`mt-4 flex items-center justify-between border-t pt-3 text-xs ${
                    isSelected
                      ? "border-[#2C2A27] text-[#A8A29E]"
                      : "border-[#EFECE5] text-[#7C776E]"
                  }`}
                >
                  <span className="font-mono text-[11px] tracking-wide">{proj.code}</span>

                  {isSelected ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#34D399]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                      Tracking now
                    </span>
                  ) : isPausedSelected ? (
                    <span className="inline-flex items-center gap-1 font-medium text-[#0D9488]">
                      Resume timer
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-[#111110]">
                      Switch timer
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Multi-Currency Session Ledger */}
        <div className="mt-5 overflow-hidden rounded-xl border border-[#E7E2D8] bg-[#FFFFFF] shadow-card-warm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E2D8] bg-[#FBF9F5] px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <span className="text-sm font-semibold text-[#111110]">Session ledger</span>
              <span className="text-xs text-[#7C776E]">
                Locked rate &amp; currency snapshots per entry
              </span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-md border border-[#E7E2D8] bg-[#FFFFFF] px-2.5 py-1">
              <span className="font-mono text-[10px] font-medium tracking-wider text-[#7C776E] uppercase">
                Uninvoiced
              </span>
              <span className="h-3 w-px bg-[#E7E2D8]" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold text-[#111110] tabular-nums">
                {uninvoicedTotals}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E2D8] bg-[#FAF8F4] text-[11px] font-medium tracking-wider text-[#7C776E] uppercase">
                  <th className="px-4 py-2.5 font-medium sm:px-5">Project</th>
                  <th className="px-4 py-2.5 font-medium">Session &amp; status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Rate</th>
                  <th className="px-4 py-2.5 text-right font-medium">Duration</th>
                  <th className="px-4 py-2.5 text-right font-medium sm:px-5">Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE5]">
                {rows.map((row) => {
                  const earnedCents = calculateEarnedCents(row.durationSeconds, row.rateCents);

                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        row.status === "just_logged"
                          ? "bg-[#ECFDF5]/40 hover:bg-[#ECFDF5]/60"
                          : "hover:bg-[#FBF9F5]"
                      }`}
                    >
                      <td className="px-4 py-3 whitespace-nowrap sm:px-5">
                        <div className="flex items-center gap-2 font-medium text-[#111110]">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: row.accentColor }}
                          />
                          <span>{row.project}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-[#4B4843]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{row.note}</span>
                          {row.status === "just_logged" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#047857]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                              {row.invoiceTag}
                            </span>
                          )}
                          {row.status === "uninvoiced" && (
                            <span className="inline-flex items-center rounded-full border border-[#E7E2D8] bg-[#F5F1E8] px-2 py-0.5 font-mono text-[10px] font-medium text-[#57534E]">
                              {row.invoiceTag}
                            </span>
                          )}
                          {row.status === "invoiced" && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#DDD6C9] bg-[#F7F4EE] px-2 py-0.5 font-mono text-[10px] font-medium text-[#4B4843]">
                              <Lock className="h-2.5 w-2.5 text-[#7C776E]" />
                              {row.invoiceTag}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right font-mono text-xs text-[#4B4843] tabular-nums whitespace-nowrap">
                        {formatRate(row.rateCents, row.currency)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono text-xs text-[#111110] tabular-nums whitespace-nowrap">
                        {formatTimer(row.durationSeconds)}
                      </td>

                      <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-[#111110] tabular-nums whitespace-nowrap sm:px-5">
                        {formatCurrency(earnedCents, row.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
