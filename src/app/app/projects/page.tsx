"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useTimer } from "@/components/workspace/TimerContext";
import {
  centsToDollarsInput,
  dollarsToCents,
  formatCurrency,
  formatDecimalHours,
  formatRate,
} from "@/lib/money";
import { Button, Input, Label, Modal, Select } from "@/components/ui/primitives";

interface ProjectRow {
  id: string;
  clientId: string;
  clientName: string;
  clientContact: string;
  currency: string;
  name: string;
  code: string | null;
  hourlyRateCents: number;
  budgetHours: number | null;
  budgetPeriod: "TOTAL" | "MONTHLY";
  status: "ACTIVE" | "PAUSED" | "ARCHIVED";
  entryCount: number;
  totalSeconds: number;
  monthlySeconds: number;
  billableSeconds: number;
  totalEarnedCents: number;
  uninvoicedSeconds: number;
  uninvoicedCents: number;
  isRunning: boolean;
}

interface ClientOption {
  id: string;
  name: string;
  company: string | null;
  currency: string;
  archived: boolean;
}

export default function ProjectsPage() {
  const { activeEntry, startTimer, stopTimer, busy, refreshProjects, dataVersion } = useTimer();

  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED" | "ARCHIVED">("ALL");
  const [pageError, setPageError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectRow | null>(null);
  const [clientId, setClientId] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [rateDollars, setRateDollars] = useState("100");
  const [budgetHours, setBudgetHours] = useState("");
  const [budgetPeriod, setBudgetPeriod] = useState<"TOTAL" | "MONTHLY">("TOTAL");
  const [status, setStatus] = useState<"ACTIVE" | "PAUSED" | "ARCHIVED">("ACTIVE");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [projRes, clientRes] = await Promise.all([
        fetch("/api/projects", { cache: "no-store" }),
        fetch("/api/clients", { cache: "no-store" }),
      ]);
      if (projRes.ok) {
        const pData = await projRes.json();
        setProjects(pData.projects ?? []);
      }
      if (clientRes.ok) {
        const cData = await clientRes.json();
        setClients(cData.clients ?? []);
      }
    } catch {
      setPageError("Failed to load projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, dataVersion]);

  function openNewModal() {
    setEditing(null);
    const firstClient = clients.find((c) => !c.archived) ?? clients[0];
    setClientId(firstClient?.id ?? "");
    setName("");
    setCode("");
    setRateDollars("125");
    setBudgetHours("");
    setBudgetPeriod("TOTAL");
    setStatus("ACTIVE");
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(project: ProjectRow) {
    setEditing(project);
    setClientId(project.clientId);
    setName(project.name);
    setCode(project.code ?? "");
    setRateDollars(centsToDollarsInput(project.hourlyRateCents));
    setBudgetHours(project.budgetHours ? String(project.budgetHours) : "");
    setBudgetPeriod(project.budgetPeriod || "TOTAL");
    setStatus(project.status);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    let hourlyRateCents: number;
    try {
      hourlyRateCents = dollarsToCents(rateDollars);
      if (hourlyRateCents < 0) throw new Error("Rate must be non-negative");
    } catch {
      setFormError("Enter a valid hourly rate (e.g. 95 or 125.50)");
      return;
    }

    const parsedBudget = budgetHours.trim() ? parseInt(budgetHours.trim(), 10) : null;
    if (budgetHours.trim() && (Number.isNaN(parsedBudget!) || parsedBudget! < 1)) {
      setFormError("Budget hours must be a positive whole number");
      return;
    }

    setSaving(true);
    try {
      const endpoint = editing ? `/api/projects/${editing.id}` : "/api/projects";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          name,
          code: code.trim() || null,
          hourlyRateCents,
          budgetHours: parsedBudget,
          budgetPeriod,
          status,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Unable to save project");
        setSaving(false);
        return;
      }
      setModalOpen(false);
      await Promise.all([loadData(), refreshProjects()]);
    } catch {
      setFormError("Network error while saving project");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project: ProjectRow) {
    if (!window.confirm(`Delete project "${project.name}" and its uninvoiced entries?`)) return;
    setPageError(null);
    const res = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPageError(data.error || "Unable to delete project");
      return;
    }
    await Promise.all([loadData(), refreshProjects()]);
  }

  const filtered =
    statusFilter === "ALL" ? projects : projects.filter((p) => p.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#18181B]">
          Projects
        </h1>
        <div className="flex items-center gap-2.5">
          <Link
            href="/app/clients"
            className="inline-flex h-10 items-center rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] hover:border-[#A1A1AA] hover:bg-[#FAFAFA]"
          >
            Clients
          </Link>
          <Button onClick={openNewModal}>New project</Button>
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

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E4E4E7]">
        {(["ALL", "ACTIVE", "PAUSED", "ARCHIVED"] as const).map((tab) => {
          const label =
            tab === "ALL"
              ? "All"
              : tab === "ACTIVE"
              ? "Active"
              : tab === "PAUSED"
              ? "Paused"
              : "Archived";
          const count =
            tab === "ALL" ? projects.length : projects.filter((p) => p.status === tab).length;
          const active = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`-mb-px border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[#18181B] text-[#18181B]"
                  : "border-transparent text-[#71717A] hover:text-[#18181B]"
              }`}
            >
              {label} <span className="ml-1 font-mono text-xs text-[#71717A] tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF]">
        {loading ? (
          <div className="p-6 text-sm text-[#71717A]">Loading projects...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-sm text-[#52525B]">
            No projects found.{" "}
            {clients.length === 0 ? (
              <Link href="/app/clients" className="font-medium text-[#18181B] underline">
                Add a client first
              </Link>
            ) : (
              <button
                type="button"
                onClick={openNewModal}
                className="font-medium text-[#18181B] underline cursor-pointer"
              >
                Create your first project
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]">
                  <th className="px-5 py-3 font-medium">Project</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium text-right">Rate</th>
                  <th className="px-3 py-3 font-medium text-right">Logged</th>
                  <th className="px-3 py-3 font-medium text-right">Uninvoiced</th>
                  <th className="px-3 py-3 font-medium text-right">Earned</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {filtered.map((project) => {
                  const isRunningThis = activeEntry?.projectId === project.id;
                  const isMonthly = project.budgetPeriod === "MONTHLY";
                  const trackedSecs = isMonthly ? project.monthlySeconds : project.totalSeconds;
                  const loggedHours = formatDecimalHours(trackedSecs);
                  const budgetPct = project.budgetHours
                    ? Math.min(100, Math.round((trackedSecs / 3600 / project.budgetHours) * 100))
                    : null;

                  return (
                    <tr
                      key={project.id}
                      className={
                        isRunningThis
                          ? "bg-[#FAFAFA] border-l-2 border-l-[#16A34A]"
                          : "hover:bg-[#FAFAFA]"
                      }
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#18181B]">{project.name}</span>
                          {project.code && (
                            <span className="font-mono text-xs text-[#71717A]">
                              {project.code}
                            </span>
                          )}
                          {isRunningThis && (
                            <span className="border-l-2 border-[#16A34A] pl-1.5 font-mono text-xs font-semibold text-[#18181B] uppercase">
                              Live
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-[#52525B]">{project.clientName}</div>
                      </td>
                      <td className="px-3 py-4 text-[#3F3F46]">
                        {project.status === "ACTIVE"
                          ? "Active"
                          : project.status === "PAUSED"
                          ? "Paused"
                          : "Archived"}
                      </td>
                      <td className="px-3 py-4 text-right font-mono font-semibold text-[#18181B] tabular-nums whitespace-nowrap">
                        {formatRate(project.hourlyRateCents, project.currency)}
                      </td>
                      <td className="px-3 py-4 text-right whitespace-nowrap">
                        <div className="font-mono text-[#18181B] tabular-nums">
                          {loggedHours}h
                          {project.budgetHours ? (
                            <span className="text-xs text-[#71717A]">
                              {" "}
                              / {project.budgetHours}h{isMonthly ? " / mo" : ""}
                            </span>
                          ) : null}
                        </div>
                        {budgetPct !== null && (
                          <div className="ml-auto mt-1.5 h-1 w-24 bg-[#E4E4E7]">
                            <div
                              className="h-full bg-[#18181B]"
                              style={{ width: `${budgetPct}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-4 text-right font-mono text-[#18181B] tabular-nums whitespace-nowrap">
                        {formatCurrency(project.uninvoicedCents, project.currency)}
                      </td>
                      <td className="px-3 py-4 text-right font-mono font-semibold text-[#18181B] tabular-nums whitespace-nowrap">
                        {formatCurrency(project.totalEarnedCents, project.currency)}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {project.status !== "ARCHIVED" && (
                            <Button
                              size="sm"
                              variant={isRunningThis ? "primary" : "secondary"}
                              disabled={busy}
                              onClick={() =>
                                isRunningThis
                                  ? void stopTimer()
                                  : void startTimer(project.id, "", true)
                              }
                            >
                              {isRunningThis ? "Stop" : "Start"}
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => openEditModal(project)}>
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void handleDelete(project)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit project" : "New project"}
        description={
          editing
            ? "Hourly rate changes apply only to future sessions. Logged entries retain their recorded rate snapshot."
            : "Assign a client and hourly rate for this project."
        }
      >
        {clients.length === 0 ? (
          <div className="space-y-4 text-sm text-[#52525B]">
            <p>Create at least one client before adding a project.</p>
            <Link
              href="/app/clients"
              className="inline-flex h-10 items-center rounded-md bg-[#18181B] px-4 text-sm font-medium text-[#FAFAFA]"
            >
              Go to Clients
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            {formError && (
              <div className="rounded-md border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#18181B]">
                {formError}
              </div>
            )}

            <div>
              <Label htmlFor="proj-client">Client</Label>
              <Select
                id="proj-client"
                required
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company ? `${c.company} (${c.name})` : c.name} — {c.currency}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label htmlFor="proj-name">Project name</Label>
                <Input
                  id="proj-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="API Rate-Limit Audit"
                />
              </div>
              <div>
                <Label htmlFor="proj-code">Code</Label>
                <Input
                  id="proj-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="NS-API"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="proj-rate">
                  Hourly rate ({clients.find((c) => c.id === clientId)?.currency || "USD"})
                </Label>
                <Input
                  id="proj-rate"
                  required
                  inputMode="decimal"
                  value={rateDollars}
                  onChange={(e) => setRateDollars(e.target.value)}
                  placeholder="125"
                  className="tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="proj-status">Status</Label>
                <Select
                  id="proj-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "ACTIVE" | "PAUSED" | "ARCHIVED")
                  }
                >
                  <option value="ACTIVE">Active</option>
                  <option value="PAUSED">Paused</option>
                  <option value="ARCHIVED">Archived</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="proj-budget">Hour cap / retainer</Label>
                <Input
                  id="proj-budget"
                  inputMode="numeric"
                  value={budgetHours}
                  onChange={(e) => setBudgetHours(e.target.value)}
                  placeholder="Optional (e.g. 20)"
                  className="tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="proj-budget-period">Cap period</Label>
                <Select
                  id="proj-budget-period"
                  value={budgetPeriod}
                  onChange={(e) => setBudgetPeriod(e.target.value as "TOTAL" | "MONTHLY")}
                >
                  <option value="TOTAL">Total project cap</option>
                  <option value="MONTHLY">Monthly retainer</option>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editing ? "Save changes" : "Create project"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
