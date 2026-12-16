"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useTimer } from "./TimerContext";
import {
  calculateEarnedCents,
  formatCurrency,
  formatDurationCompact,
  formatRate,
  formatTimer,
} from "@/lib/money";
import { Kbd } from "@/components/ui/primitives";
import type { SafeUser } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/app", label: "Overview", key: "1", exact: true },
  { href: "/app/projects", label: "Projects", key: "2", exact: false },
  { href: "/app/clients", label: "Clients", key: "3", exact: false },
  { href: "/app/logs", label: "Time Logs", key: "4", exact: false },
  { href: "/app/invoices", label: "Invoices", key: "5", exact: false },
  { href: "/app/settings", label: "Settings", key: "6", exact: false },
];

export function WorkspaceShell({
  user: initialUser,
  children,
}: {
  user: SafeUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    activeEntry,
    elapsedSeconds,
    idleSecondsDetected,
    projects,
    busy,
    error,
    startTimer,
    stopTimer,
    updateActiveTimer,
    keepIdleTime,
    discardIdleAndContinue,
    discardIdleAndStop,
    clearError,
  } = useTimer();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    if (activeEntry) return activeEntry.projectId;
    const firstActive = projects.find((p) => p.status === "ACTIVE") ?? projects[0];
    return firstActive?.id ?? "";
  });
  const [noteInput, setNoteInput] = useState<string>(activeEntry?.description ?? "");

  const selectableProjects = projects.filter((p) => p.status !== "ARCHIVED");

  useEffect(() => {
    if (activeEntry) {
      setSelectedProjectId(activeEntry.projectId);
      setNoteInput(activeEntry.description ?? "");
    } else if (!selectedProjectId && selectableProjects.length > 0) {
      setSelectedProjectId(selectableProjects[0].id);
    }
  }, [activeEntry, selectableProjects, selectedProjectId]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const activeCurrency = activeEntry
    ? activeEntry.project.client.currency || "USD"
    : selectedProject?.currency || "USD";

  const activeRateCents = activeEntry
    ? activeEntry.hourlyRateCentsSnapshot
    : selectedProject?.hourlyRateCents ?? 0;

  const liveEarnedCents = activeEntry
    ? activeEntry.billable
      ? calculateEarnedCents(elapsedSeconds, activeEntry.hourlyRateCentsSnapshot)
      : 0
    : 0;

  const handleStartStop = useCallback(async () => {
    if (busy) return;
    if (activeEntry) {
      await stopTimer(noteInput);
      setNoteInput("");
    } else if (selectedProjectId) {
      await startTimer(selectedProjectId, noteInput, true);
    }
  }, [activeEntry, busy, noteInput, selectedProjectId, startTimer, stopTimer]);

  // Keyboard-first shortcuts: S toggles timer, 1-6 switches views
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleStartStop();
        return;
      }
      const navMatch = NAV_ITEMS.find((item) => item.key === e.key);
      if (navMatch) {
        e.preventDefault();
        router.push(navMatch.href);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleStartStop, router]);

  async function handleProjectChange(newProjectId: string) {
    setSelectedProjectId(newProjectId);
    if (activeEntry && newProjectId && newProjectId !== activeEntry.projectId) {
      await startTimer(newProjectId, "", true);
      setNoteInput("");
    }
  }

  async function handleNoteBlur() {
    if (activeEntry && noteInput !== activeEntry.description) {
      await updateActiveTimer({ description: noteInput });
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#18181B] text-[#F4F4F5]">
      <div className="flex h-16 items-center justify-between border-b border-[#27272A] px-5">
        <Link
          href="/app"
          className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-[#FAFAFA]"
        >
          <span className="inline-block h-3.5 w-3.5 bg-[#FAFAFA]" aria-hidden="true" />
          <span>Chronoquire</span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation"
          className="rounded p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center justify-between rounded-md px-3.5 py-2.5 text-[15px] transition-colors ${
                active
                  ? "bg-[#27272A] font-medium text-[#FAFAFA] border-l-2 border-[#FAFAFA] rounded-l-none"
                  : "text-[#A1A1AA] hover:bg-[#27272A]/60 hover:text-[#FAFAFA]"
              }`}
            >
              <span>{item.label}</span>
              <span className="hidden font-mono text-xs text-[#52525B] group-hover:text-[#A1A1AA] lg:inline">
                {item.key}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#27272A] px-5 py-4">
        <div className="truncate text-sm font-medium text-[#FAFAFA]">
          {initialUser.invoiceIssuerMode === "PERSONAL"
            ? initialUser.name
            : initialUser.businessName || initialUser.name}
        </div>
        <div className="mt-0.5 truncate text-xs text-[#A1A1AA]">{initialUser.email}</div>
        <div className="mt-3.5 flex items-center gap-3 text-xs text-[#A1A1AA]">
          <Link href="/app/settings" className="hover:text-[#FAFAFA]">
            Billing profile
          </Link>
          <span className="text-[#3F3F46]">/</span>
          <button
            type="button"
            onClick={handleLogout}
            className="hover:text-[#FAFAFA] cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F4F5] text-[#18181B]">
      {/* Desktop Fixed Sidebar — Unified #18181B Graphite */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[240px] border-r border-[#27272A] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Collapsible Dark Graphite Drawer */}
      {drawerOpen && (
        <div
          className="no-print fixed inset-0 z-40 flex lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="fixed inset-0 bg-[#18181B]/55" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-50 w-68 max-w-[82vw] border-r border-[#27272A]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-screen flex-col lg:pl-[240px]">
        {/* Persistent Dark Graphite Live Timer Bar — Matches Sidebar #18181B Seamlessly */}
        <header className="no-print sticky top-0 z-20 border-b border-[#27272A] bg-[#18181B] text-[#FAFAFA]">
          <div className="flex flex-col gap-2.5 px-4 py-3 sm:px-6 lg:h-16 lg:flex-row lg:items-center lg:gap-3 lg:py-0">
            {/* Row 1 on mobile / Left group on desktop */}
            <div className="flex min-w-0 items-center gap-2.5 lg:w-[290px] lg:shrink-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation"
                className="shrink-0 rounded border border-[#3F3F46] bg-[#27272A] p-2 text-[#E4E4E7] hover:text-[#FAFAFA] lg:hidden cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>

              <select
                aria-label="Active timer project"
                value={selectedProjectId}
                onChange={(e) => void handleProjectChange(e.target.value)}
                disabled={busy || selectableProjects.length === 0}
                className="h-10 min-w-0 flex-1 rounded-md border border-[#3F3F46] bg-[#27272A] px-3 text-sm font-medium text-[#FAFAFA] focus:border-[#A1A1AA] focus:outline-none disabled:opacity-60"
              >
                {selectableProjects.length === 0 ? (
                  <option value="">No active projects</option>
                ) : (
                  selectableProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatRate(p.hourlyRateCents, p.currency)})
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Row 2 on mobile / Middle + Right on desktop */}
            <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
              <input
                type="text"
                aria-label="Session note"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                onBlur={() => void handleNoteBlur()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
                    if (!activeEntry && selectedProjectId) {
                      void handleStartStop();
                    }
                  }
                }}
                placeholder="Session note..."
                className="h-10 min-w-0 flex-1 rounded-md border border-[#3F3F46] bg-[#27272A] px-3.5 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] focus:border-[#A1A1AA] focus:outline-none"
              />

              <div className="hidden shrink-0 items-center gap-3 text-sm sm:flex">
                <span className="text-[#A1A1AA] tabular-nums">
                  {activeRateCents > 0 ? formatRate(activeRateCents, activeCurrency) : "—"}
                </span>
                <span className="text-[#3F3F46]">/</span>
                <span
                  data-testid="live-timer-earned"
                  className="font-mono text-[#E4E4E7] tabular-nums"
                >
                  {formatCurrency(liveEarnedCents, activeCurrency)}
                </span>
              </div>

              <div
                className={`flex h-10 shrink-0 items-center gap-2 rounded-md px-3 ${
                  activeEntry
                    ? "border-l-2 border-[#16A34A] bg-[#27272A]"
                    : "bg-[#27272A]/60"
                }`}
              >
                {activeEntry && (
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-[#22C55E] uppercase">
                    Live
                  </span>
                )}
                <span
                  data-testid="live-timer-clock"
                  className="font-mono text-base font-semibold tracking-tight text-[#FAFAFA] tabular-nums"
                >
                  {formatTimer(elapsedSeconds)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleStartStop()}
                disabled={busy || (!activeEntry && !selectedProjectId)}
                className={`inline-flex h-10 min-w-[78px] shrink-0 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  activeEntry
                    ? "border border-[#52525B] bg-[#27272A] text-[#FAFAFA] hover:bg-[#3F3F46]"
                    : "border border-[#FAFAFA] bg-[#FAFAFA] text-[#18181B] hover:bg-[#E4E4E7]"
                }`}
              >
                <span>{activeEntry ? "Stop" : "Start"}</span>
                {!activeEntry && <Kbd>S</Kbd>}
              </button>
            </div>
          </div>

          {idleSecondsDetected !== null && activeEntry && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#27272A] bg-[#27272A] px-4 py-2.5 text-sm text-[#FAFAFA] sm:px-6">
              <span>
                Inactive for{" "}
                <strong className="font-mono tabular-nums">
                  {formatDurationCompact(idleSecondsDetected)}
                </strong>{" "}
                while tracking {activeEntry.project.name}.
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={keepIdleTime}
                  className="h-8 rounded border border-[#52525B] px-3 text-xs font-medium text-[#E4E4E7] hover:bg-[#3F3F46] cursor-pointer"
                >
                  Keep all
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void discardIdleAndContinue()}
                  className="h-8 rounded border border-[#52525B] px-3 text-xs font-medium text-[#FAFAFA] hover:bg-[#3F3F46] cursor-pointer"
                >
                  Trim {formatDurationCompact(idleSecondsDetected)} &amp; continue
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void discardIdleAndStop()}
                  className="h-8 rounded bg-[#FAFAFA] px-3 text-xs font-medium text-[#18181B] hover:bg-[#E4E4E7] cursor-pointer"
                >
                  Trim &amp; stop
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-between border-t border-[#27272A] bg-[#27272A] px-4 py-2 text-sm text-[#E4E4E7] sm:px-6">
              <span>{error}</span>
              <button
                type="button"
                onClick={clearError}
                className="text-[#FAFAFA] underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
        </header>

        {/* Workspace Content */}
        <main className="print-container flex-1 px-4 py-7 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
