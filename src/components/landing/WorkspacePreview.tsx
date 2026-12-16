"use client";

import { useEffect, useState } from "react";
import { calculateEarnedCents, formatCurrency, formatRate, formatTimer } from "@/lib/money";

const DEMO_PROJECTS = [
  {
    id: "ns",
    code: "NS-ROUTE",
    name: "Dispatch Routing Console",
    client: "Northstar Logistics",
    currency: "USD",
    rateCents: 14500,
    retainerText: "24.1h / 60h cap",
    retainerPct: 40,
  },
  {
    id: "kh",
    code: "KH-PORTAL",
    name: "Patient Intake Portal",
    client: "Kestrel Health",
    currency: "USD",
    rateCents: 12500,
    retainerText: "18.8h / 25h / mo · 6.2h left",
    retainerPct: 75,
  },
  {
    id: "ba",
    code: "BA-CMS",
    name: "Portfolio CMS Rebuild",
    client: "Bramwell Architecture",
    currency: "EUR",
    rateCents: 9500,
    retainerText: "11.8h / 40h cap",
    retainerPct: 30,
  },
];

interface PreviewRow {
  id: string;
  project: string;
  note: string;
  currency: string;
  rateCents: number;
  durationSeconds: number;
  invoiceTag: string;
}

const INITIAL_ROWS: PreviewRow[] = [
  {
    id: "r1",
    project: "Dispatch Routing Console",
    note: "Carrier webhook signature verification",
    currency: "USD",
    rateCents: 14500,
    durationSeconds: 5700,
    invoiceTag: "Uninvoiced",
  },
  {
    id: "r2",
    project: "Portfolio CMS Rebuild",
    note: "Typography scale refinement for mobile drawers",
    currency: "EUR",
    rateCents: 9500,
    durationSeconds: 6300,
    invoiceTag: "Uninvoiced",
  },
  {
    id: "r3",
    project: "Patient Intake Portal",
    note: "Multi-step intake validation (prior Q3 rate)",
    currency: "USD",
    rateCents: 11000,
    durationSeconds: 13500,
    invoiceTag: "INV-2026-002",
  },
];

export function WorkspacePreview() {
  const [running, setRunning] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [elapsed, setElapsed] = useState(5174); // 01:26:14
  const [note, setNote] = useState("Live route pricing verification");
  const [rows, setRows] = useState<PreviewRow[]>(INITIAL_ROWS);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const activeProject = DEMO_PROJECTS[selectedIdx];
  const liveEarned = calculateEarnedCents(elapsed, activeProject.rateCents);

  function commitCurrentSession() {
    if (elapsed < 1) return;
    const entry: PreviewRow = {
      id: `live-${Date.now()}`,
      project: activeProject.name,
      note: note.trim() || "Tracked work session",
      currency: activeProject.currency,
      rateCents: activeProject.rateCents,
      durationSeconds: elapsed,
      invoiceTag: "Just logged",
    };
    setRows((prev) => [entry, ...prev.slice(0, 4)]);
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
    setElapsed(0);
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

  return (
    <div className="overflow-hidden rounded-md border border-[#D4D4D8] bg-[#FFFFFF]">
      {/* Unified #18181B Dark Graphite Live Timer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] bg-[#18181B] px-5 py-3.5 text-[#FAFAFA]">
        <div className="flex flex-1 flex-wrap items-center gap-3 min-w-0">
          <span className="font-mono text-xs font-semibold tracking-wider text-[#A1A1AA] uppercase">
            Live switchboard
          </span>
          <input
            type="text"
            aria-label="Preview session note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Type a task note..."
            className="h-9 min-w-[180px] flex-1 max-w-md rounded-md border border-[#3F3F46] bg-[#27272A] px-3 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:border-[#A1A1AA] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 items-center gap-2.5 rounded-md px-3 ${
              running ? "border-l-2 border-[#16A34A] bg-[#27272A]" : "bg-[#27272A]/60"
            }`}
          >
            {running && (
              <span className="font-mono text-[11px] font-semibold tracking-wider text-[#22C55E] uppercase">
                Live
              </span>
            )}
            <span className="font-mono text-sm font-semibold text-[#FAFAFA] tabular-nums">
              {formatTimer(elapsed)}
            </span>
            <span className="font-mono text-xs text-[#A1A1AA] tabular-nums">
              {formatCurrency(liveEarned, activeProject.currency)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleRun}
            className={`h-9 rounded-md px-4 text-sm font-medium transition-colors cursor-pointer ${
              running
                ? "border border-[#52525B] bg-[#27272A] text-[#FAFAFA] hover:bg-[#3F3F46]"
                : "border border-[#FAFAFA] bg-[#FAFAFA] text-[#18181B] hover:bg-[#E4E4E7]"
            }`}
          >
            {running ? "Stop & log" : "Start"}
          </button>
        </div>
      </div>

      {/* Tactile Switchboard Tiles Inside Preview */}
      <div className="bg-[#F4F4F5] p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#52525B]">
          <span className="font-medium uppercase tracking-wider">
            Click any project to switch rates and currencies live
          </span>
          <span className="hidden sm:inline">
            Switching commits the running session into the ledger below
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {DEMO_PROJECTS.map((proj, idx) => {
            const isSelected = running && idx === selectedIdx;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => handleSelectProject(idx)}
                className={`flex flex-col justify-between rounded-md border p-4 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? "border-[#18181B] border-t-2 border-t-[#16A34A] bg-[#18181B] text-[#FAFAFA]"
                    : "border-[#E4E4E7] bg-[#FFFFFF] text-[#18181B] hover:border-[#18181B]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{proj.name}</div>
                    <div
                      className={`mt-0.5 text-xs ${
                        isSelected ? "text-[#A1A1AA]" : "text-[#52525B]"
                      }`}
                    >
                      {proj.client} · {proj.currency}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-medium tabular-nums">
                    {formatRate(proj.rateCents, proj.currency)}
                  </span>
                </div>

                <div className="mt-3.5">
                  <div
                    className={`mb-1 text-[11px] tabular-nums ${
                      isSelected ? "text-[#A1A1AA]" : "text-[#71717A]"
                    }`}
                  >
                    {proj.retainerText}
                  </div>
                  <div
                    className={`h-1 w-full ${isSelected ? "bg-[#27272A]" : "bg-[#E4E4E7]"}`}
                  >
                    <div
                      className={`h-full ${isSelected ? "bg-[#FAFAFA]" : "bg-[#18181B]"}`}
                      style={{ width: `${proj.retainerPct}%` }}
                    />
                  </div>
                </div>

                <div
                  className={`mt-3.5 flex items-center justify-between border-t pt-2.5 text-xs ${
                    isSelected
                      ? "border-[#27272A] text-[#A1A1AA]"
                      : "border-[#E4E4E7] text-[#52525B]"
                  }`}
                >
                  <span className="font-mono">{proj.code}</span>
                  <span
                    className={
                      isSelected ? "font-semibold text-[#FAFAFA]" : "font-medium text-[#18181B]"
                    }
                  >
                    {isSelected ? "Running — Click to log" : "Switch timer"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Live-Updating Timesheet Table */}
        <div className="mt-5 overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] px-4 py-3">
            <span className="text-sm font-semibold text-[#18181B]">Session ledger</span>
            <span className="text-xs text-[#71717A]">
              Rate &amp; currency snapshots locked per session
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]">
                  <th className="px-4 py-2.5 font-medium">Project</th>
                  <th className="px-4 py-2.5 font-medium">Session</th>
                  <th className="px-4 py-2.5 font-medium text-right">Rate</th>
                  <th className="px-4 py-2.5 font-medium text-right">Duration</th>
                  <th className="px-4 py-2.5 font-medium text-right">Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3 font-medium text-[#18181B] whitespace-nowrap">
                      {row.project}
                    </td>
                    <td className="px-4 py-3 text-[#3F3F46]">
                      <span>{row.note}</span>
                      <span className="ml-2 font-mono text-xs text-[#71717A]">
                        {row.invoiceTag}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#3F3F46] tabular-nums whitespace-nowrap">
                      {formatRate(row.rateCents, row.currency)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#18181B] tabular-nums whitespace-nowrap">
                      {formatTimer(row.durationSeconds)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#18181B] tabular-nums whitespace-nowrap">
                      {formatCurrency(
                        calculateEarnedCents(row.durationSeconds, row.rateCents),
                        row.currency
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
