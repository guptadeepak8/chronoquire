"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTimer } from "@/components/workspace/TimerContext";
import {
  calculateEarnedCents,
  formatCurrency,
  formatCurrencyTotals,
  formatDecimalHours,
  formatRate,
  formatTimer,
} from "@/lib/money";
import { Button, Input, Label, Modal, Select } from "@/components/ui/primitives";

interface TimeEntryRow {
  id: string;
  projectId: string;
  projectName: string;
  projectCode: string | null;
  currentProjectRateCents: number;
  clientId: string;
  clientName: string;
  currency: string;
  description: string;
  startTime: string;
  endTime: string | null;
  durationSeconds: number;
  hourlyRateCentsSnapshot: number;
  billable: boolean;
  earnedCents: number;
  invoiceId: string | null;
  invoiceNumber: string | null;
  invoiceStatus: "DRAFT" | "SENT" | "PAID" | null;
  isRunning: boolean;
}

interface Summary {
  count: number;
  totalDurationSeconds: number;
  billableDurationSeconds: number;
  earnedByCurrency: Record<string, number>;
  uninvoicedByCurrency: Record<string, number>;
}

interface ClientOpt {
  id: string;
  name: string;
  company: string | null;
}

function todayDateInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addMinutesToTimeString(timeStr: string, minutesToAdd: number): string {
  const [hStr, mStr] = timeStr.split(":");
  const baseMins = parseInt(hStr || "9", 10) * 60 + parseInt(mStr || "0", 10);
  const clamped = Math.min(23 * 60 + 55, baseMins + minutesToAdd);
  const hh = String(Math.floor(clamped / 60)).padStart(2, "0");
  const mm = String(clamped % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function TimeLogsContent() {
  const searchParams = useSearchParams();
  const { projects, startTimer, busy, dataVersion, notifyDataChanged } = useTimer();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [entries, setEntries] = useState<TimeEntryRow[]>([]);
  const [summary, setSummary] = useState<Summary>({
    count: 0,
    totalDurationSeconds: 0,
    billableDurationSeconds: 0,
    earnedByCurrency: {},
    uninvoicedByCurrency: {},
  });
  const [clients, setClients] = useState<ClientOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // Filters
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [projectId, setProjectId] = useState("all");
  const [clientId, setClientId] = useState("all");
  const [status, setStatus] = useState<"all" | "uninvoiced" | "invoiced" | "nonbillable">("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editProjectId, setEditProjectId] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editMinutes, setEditMinutes] = useState("60");
  const [editBillable, setEditBillable] = useState(true);
  const [savingInline, setSavingInline] = useState(false);

  // Manual entry modal
  const [manualOpen, setManualOpen] = useState(searchParams.get("new") === "1");
  const [mProjectId, setMProjectId] = useState("");
  const [mDate, setMDate] = useState(todayDateInput);
  const [mStartTime, setMStartTime] = useState("09:00");
  const [mEndTime, setMEndTime] = useState("11:00");
  const [mDescription, setMDescription] = useState("");
  const [mBillable, setMBillable] = useState(true);
  const [mError, setMError] = useState<string | null>(null);
  const [savingManual, setSavingManual] = useState(false);

  // '/' hotkey focuses search quickly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || manualOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [manualOpen]);

  // 300ms debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!mProjectId && projects.length > 0) {
      const firstActive = projects.find((p) => p.status === "ACTIVE") ?? projects[0];
      setMProjectId(firstActive.id);
    }
  }, [projects, mProjectId]);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/clients", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setClients(data.clients ?? []);
      }
    })();
  }, []);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (projectId !== "all") params.set("projectId", projectId);
    if (clientId !== "all") params.set("clientId", clientId);
    if (status !== "all") params.set("status", status);
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    return params.toString();
  }, [debouncedSearch, projectId, clientId, status, fromDate, toDate]);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const url = queryString ? `/api/time-entries?${queryString}` : "/api/time-entries";
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        setPageError("Failed to load time entries");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setEntries(data.entries ?? []);
      setSummary(
        data.summary ?? {
          count: 0,
          totalDurationSeconds: 0,
          billableDurationSeconds: 0,
          earnedByCurrency: {},
          uninvoicedByCurrency: {},
        }
      );
      setPageError(null);
    } catch {
      setPageError("Network error while loading time entries");
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries, dataVersion]);

  function startInlineEdit(row: TimeEntryRow) {
    setEditingId(row.id);
    setEditProjectId(row.projectId);
    setEditDescription(row.description);
    setEditMinutes(String(Math.max(1, Math.round(row.durationSeconds / 60))));
    setEditBillable(row.billable);
    setPageError(null);
  }

  async function saveInlineEdit(id: string) {
    const mins = parseInt(editMinutes, 10);
    if (Number.isNaN(mins) || mins < 1) {
      setPageError("Duration must be at least 1 minute");
      return;
    }
    setSavingInline(true);
    setPageError(null);
    try {
      const res = await fetch(`/api/time-entries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: editProjectId,
          description: editDescription,
          durationSeconds: mins * 60,
          billable: editBillable,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPageError(data.error || "Unable to update entry");
        setSavingInline(false);
        return;
      }
      setEditingId(null);
      notifyDataChanged();
      await loadEntries();
    } catch {
      setPageError("Network error while updating entry");
    } finally {
      setSavingInline(false);
    }
  }

  async function handleDelete(row: TimeEntryRow) {
    if (!window.confirm("Delete this time entry?")) return;
    setPageError(null);
    const res = await fetch(`/api/time-entries/${row.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPageError(data.error || "Unable to delete entry");
      return;
    }
    notifyDataChanged();
    await loadEntries();
  }

  const manualPreview = useMemo(() => {
    const start = new Date(`${mDate}T${mStartTime}:00`);
    const end = new Date(`${mDate}T${mEndTime}:00`);
    const secs = Math.floor((end.getTime() - start.getTime()) / 1000);
    const proj = projects.find((p) => p.id === mProjectId);
    const rate = proj?.hourlyRateCents ?? 0;
    const currency = proj?.currency || "USD";
    const valid = !Number.isNaN(secs) && secs > 0;
    return {
      valid,
      secs: valid ? secs : 0,
      rate,
      currency,
      earned: valid && mBillable ? calculateEarnedCents(secs, rate) : 0,
    };
  }, [mDate, mStartTime, mEndTime, mProjectId, mBillable, projects]);

  async function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    setMError(null);
    if (!manualPreview.valid) {
      setMError("End time must be after start time");
      return;
    }

    const startIso = new Date(`${mDate}T${mStartTime}:00`).toISOString();
    const endIso = new Date(`${mDate}T${mEndTime}:00`).toISOString();

    setSavingManual(true);
    try {
      const res = await fetch("/api/time-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: mProjectId,
          description: mDescription,
          startTime: startIso,
          endTime: endIso,
          billable: mBillable,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMError(data.error || "Unable to create entry");
        setSavingManual(false);
        return;
      }
      setManualOpen(false);
      setMDescription("");
      notifyDataChanged();
      await loadEntries();
    } catch {
      setMError("Network error while creating entry");
    } finally {
      setSavingManual(false);
    }
  }

  const hasActiveFilters =
    Boolean(searchInput) ||
    projectId !== "all" ||
    clientId !== "all" ||
    status !== "all" ||
    Boolean(fromDate) ||
    Boolean(toDate);

  function resetFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setProjectId("all");
    setClientId("all");
    setStatus("all");
    setFromDate("");
    setToDate("");
  }

  const exportUrl = queryString
    ? `/api/time-entries/export?${queryString}`
    : "/api/time-entries/export";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#18181B]">
          Time Logs
        </h1>
        <div className="flex items-center gap-2.5">
          <a
            href={exportUrl}
            className="inline-flex h-10 items-center rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] hover:border-[#A1A1AA] hover:bg-[#FAFAFA]"
          >
            Export CSV
          </a>
          <Button onClick={() => setManualOpen(true)}>Manual entry</Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <Label htmlFor="logs-search">Search (press /)</Label>
            <input
              ref={searchInputRef}
              id="logs-search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Description, project, client..."
              className="h-10 w-full rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#18181B] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <Label htmlFor="logs-project">Project</Label>
            <Select
              id="logs-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="all">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="lg:col-span-2">
            <Label htmlFor="logs-client">Client</Label>
            <Select
              id="logs-client"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            >
              <option value="all">All clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company || c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="lg:col-span-2">
            <Label htmlFor="logs-status">Billing state</Label>
            <Select
              id="logs-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "all" | "uninvoiced" | "invoiced" | "nonbillable")
              }
            >
              <option value="all">All entries</option>
              <option value="uninvoiced">Uninvoiced</option>
              <option value="invoiced">Invoiced</option>
              <option value="nonbillable">Non-billable</option>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:col-span-2 lg:col-span-3">
            <div>
              <Label htmlFor="logs-from">From</Label>
              <Input
                id="logs-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-2.5 text-xs tabular-nums"
              />
            </div>
            <div>
              <Label htmlFor="logs-to">To</Label>
              <Input
                id="logs-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-2.5 text-xs tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E4E7] pt-3.5 text-sm">
          <div className="flex flex-wrap items-center gap-6 text-[#52525B] tabular-nums">
            <span>
              Entries: <strong className="font-semibold text-[#18181B]">{summary.count}</strong>
            </span>
            <span>
              Total:{" "}
              <strong className="font-mono font-semibold text-[#18181B]">
                {formatDecimalHours(summary.totalDurationSeconds)}h
              </strong>
            </span>
            <span>
              Earned:{" "}
              <strong className="font-mono font-semibold text-[#18181B]">
                {formatCurrencyTotals(summary.earnedByCurrency)}
              </strong>
            </span>
            <span>
              Uninvoiced:{" "}
              <strong className="font-mono font-semibold text-[#18181B]">
                {formatCurrencyTotals(summary.uninvoicedByCurrency)}
              </strong>
            </span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-sm font-medium text-[#18181B] underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {pageError && (
        <div className="flex items-center justify-between rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-4 py-3 text-sm text-[#18181B]">
          <span>{pageError}</span>
          <button
            type="button"
            onClick={() => setPageError(null)}
            className="text-[#52525B] underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Time Entries Table */}
      <div className="overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF]">
        {loading ? (
          <div className="p-6 text-sm text-[#71717A]">Loading time logs...</div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-sm text-[#52525B]">
            No time entries match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Project & Session</th>
                  <th className="px-3 py-3 font-medium text-right">Rate</th>
                  <th className="px-3 py-3 font-medium text-right">Duration</th>
                  <th className="px-3 py-3 font-medium text-right">Earned</th>
                  <th className="px-3 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {entries.map((entry) => {
                  const isEditing = editingId === entry.id;
                  const rateDiffers =
                    entry.hourlyRateCentsSnapshot !== entry.currentProjectRateCents;

                  if (isEditing) {
                    return (
                      <tr key={entry.id} className="bg-[#FAFAFA]">
                        <td className="px-4 py-3.5 text-xs text-[#52525B] tabular-nums whitespace-nowrap align-top">
                          {new Date(entry.startTime).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                        <td className="px-3 py-3.5 min-w-[260px] space-y-2">
                          <Select
                            aria-label="Edit project"
                            value={editProjectId}
                            onChange={(e) => setEditProjectId(e.target.value)}
                            className="h-9 text-sm"
                          >
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </Select>
                          <Input
                            aria-label="Edit description"
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="h-9 text-sm"
                          />
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono text-xs text-[#71717A] tabular-nums align-top">
                          {formatRate(entry.hourlyRateCentsSnapshot, entry.currency)}
                        </td>
                        <td className="px-3 py-3.5 text-right align-top">
                          <div className="inline-flex items-center gap-1.5">
                            <Input
                              aria-label="Edit minutes"
                              type="number"
                              min={1}
                              value={editMinutes}
                              onChange={(e) => setEditMinutes(e.target.value)}
                              className="h-9 w-20 text-right font-mono text-sm tabular-nums"
                            />
                            <span className="text-xs text-[#71717A]">m</span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right align-top">
                          <label className="inline-flex items-center gap-2 text-sm text-[#3F3F46] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editBillable}
                              onChange={(e) => setEditBillable(e.target.checked)}
                              className="h-4 w-4 accent-[#18181B]"
                            />
                            Billable
                          </label>
                        </td>
                        <td className="px-3 py-3.5 text-[#71717A] align-top">—</td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap align-top">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              disabled={savingInline}
                              onClick={() => void saveInlineEdit(entry.id)}
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={entry.id}
                      className={
                        entry.isRunning
                          ? "bg-[#FAFAFA] border-l-2 border-l-[#16A34A]"
                          : "hover:bg-[#FAFAFA]"
                      }
                    >
                      <td className="px-4 py-3.5 text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                        <div className="font-medium text-[#18181B]">
                          {new Date(entry.startTime).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </div>
                        <div className="text-[#71717A]">
                          {new Date(entry.startTime).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 max-w-md">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="font-medium text-[#18181B]">{entry.projectName}</span>
                          <span className="text-xs text-[#71717A]">{entry.clientName}</span>
                        </div>
                        <div className="mt-0.5 truncate text-sm text-[#3F3F46]">
                          {entry.description || <span className="text-[#71717A]">—</span>}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="text-[#18181B]">
                          {formatRate(entry.hourlyRateCentsSnapshot, entry.currency)}
                        </div>
                        {rateDiffers && (
                          <div
                            title={`Project current rate is ${formatRate(entry.currentProjectRateCents, entry.currency)}`}
                            className="font-sans text-[11px] text-[#71717A]"
                          >
                            Locked snapshot
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-[#18181B] tabular-nums whitespace-nowrap">
                        {entry.isRunning ? (
                          <span className="border-l-2 border-[#16A34A] pl-2 text-xs font-semibold text-[#18181B] uppercase">
                            Live
                          </span>
                        ) : (
                          formatTimer(entry.durationSeconds)
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono font-semibold text-[#18181B] tabular-nums whitespace-nowrap">
                        {entry.billable
                          ? formatCurrency(entry.earnedCents, entry.currency)
                          : "Non-billable"}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-xs">
                        {entry.invoiceId && entry.invoiceNumber ? (
                          <Link
                            href={`/app/invoices/${entry.invoiceId}`}
                            className="font-mono font-medium text-[#18181B] underline underline-offset-4"
                          >
                            {entry.invoiceNumber}
                          </Link>
                        ) : entry.billable ? (
                          <span className="text-[#71717A]">Uninvoiced</span>
                        ) : (
                          <span className="text-[#71717A]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {entry.isRunning ? (
                          <span className="text-xs text-[#71717A]">Active</span>
                        ) : (
                          <div className="inline-flex items-center gap-0.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="px-2.5"
                              disabled={busy}
                              title="Start live timer with this project and note"
                              onClick={() =>
                                void startTimer(entry.projectId, entry.description, entry.billable)
                              }
                            >
                              Resume
                            </Button>
                            {entry.invoiceId ? (
                              <span className="px-2 text-xs text-[#71717A]">Locked</span>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="px-2.5"
                                  onClick={() => startInlineEdit(entry)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="px-2.5"
                                  onClick={() => void handleDelete(entry)}
                                >
                                  Delete
                                </Button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Time Entry Modal with Quick Duration Presets */}
      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Manual time entry"
        description="Snapshots the selected project's current hourly rate onto this session."
      >
        {projects.length === 0 ? (
          <div className="space-y-3 text-sm text-[#52525B]">
            <p>Create a project before logging manual time.</p>
            <Link
              href="/app/projects"
              className="inline-flex h-10 items-center rounded-md bg-[#18181B] px-4 text-sm font-medium text-[#FAFAFA]"
            >
              Go to Projects
            </Link>
          </div>
        ) : (
          <form onSubmit={handleCreateManual} className="space-y-4">
            {mError && (
              <div className="rounded-md border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#18181B]">
                {mError}
              </div>
            )}

            <div>
              <Label htmlFor="m-project">Project</Label>
              <Select
                id="m-project"
                required
                value={mProjectId}
                onChange={(e) => setMProjectId(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.clientName} ({formatRate(p.hourlyRateCents, p.currency)})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="m-date">Date</Label>
                <Input
                  id="m-date"
                  type="date"
                  required
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="m-start">Start</Label>
                <Input
                  id="m-start"
                  type="time"
                  required
                  value={mStartTime}
                  onChange={(e) => setMStartTime(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="m-end">End</Label>
                <Input
                  id="m-end"
                  type="time"
                  required
                  value={mEndTime}
                  onChange={(e) => setMEndTime(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            {/* Quick Duration Presets */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#52525B]">Quick duration:</span>
              {[
                { label: "30m", mins: 30 },
                { label: "1h", mins: 60 },
                { label: "1.5h", mins: 90 },
                { label: "2h", mins: 120 },
                { label: "3h", mins: 180 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setMEndTime(addMinutesToTimeString(mStartTime, preset.mins))}
                  className="rounded border border-[#D4D4D8] bg-[#FAFAFA] px-2.5 py-1 font-mono text-xs text-[#18181B] hover:border-[#18181B] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <Label htmlFor="m-desc">Description</Label>
              <Input
                id="m-desc"
                value={mDescription}
                onChange={(e) => setMDescription(e.target.value)}
                placeholder="Work completed during this session"
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3 text-sm">
              <label className="inline-flex items-center gap-2 text-[#18181B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={mBillable}
                  onChange={(e) => setMBillable(e.target.checked)}
                  className="h-4 w-4 accent-[#18181B]"
                />
                Billable session
              </label>
              <div className="flex items-center gap-3 font-mono text-[#18181B] tabular-nums">
                <span>{formatTimer(manualPreview.secs)}</span>
                <span className="text-[#A1A1AA]">/</span>
                <span className="font-semibold">
                  {mBillable
                    ? formatCurrency(manualPreview.earned, manualPreview.currency)
                    : formatCurrency(0, manualPreview.currency)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setManualOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingManual}>
                {savingManual ? "Saving..." : "Log time"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default function TimeLogsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#71717A]">Loading time logs...</div>}>
      <TimeLogsContent />
    </Suspense>
  );
}
