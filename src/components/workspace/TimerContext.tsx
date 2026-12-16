"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const IDLE_THRESHOLD_SECONDS = 15 * 60; // 15 minutes of inactivity triggers trim prompt

export interface TimerProjectOption {
  id: string;
  name: string;
  code: string | null;
  hourlyRateCents: number;
  currency: string;
  clientName: string;
  status: "ACTIVE" | "PAUSED" | "ARCHIVED";
}

export interface ActiveTimerEntry {
  id: string;
  projectId: string;
  description: string;
  startTime: string;
  hourlyRateCentsSnapshot: number;
  billable: boolean;
  project: {
    id: string;
    name: string;
    code: string | null;
    hourlyRateCents: number;
    client: {
      id: string;
      name: string;
      company: string | null;
      currency: string;
    };
  };
}

interface TimerContextValue {
  activeEntry: ActiveTimerEntry | null;
  elapsedSeconds: number;
  idleSecondsDetected: number | null;
  projects: TimerProjectOption[];
  busy: boolean;
  error: string | null;
  dataVersion: number;
  startTimer: (projectId: string, description?: string, billable?: boolean) => Promise<boolean>;
  stopTimer: (description?: string, trimSeconds?: number) => Promise<boolean>;
  updateActiveTimer: (payload: {
    description?: string;
    billable?: boolean;
    trimSeconds?: number;
  }) => Promise<void>;
  keepIdleTime: () => void;
  discardIdleAndContinue: () => Promise<void>;
  discardIdleAndStop: () => Promise<void>;
  refreshTimer: () => Promise<void>;
  refreshProjects: () => Promise<void>;
  notifyDataChanged: () => void;
  clearError: () => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function TimerProvider({
  initialActiveEntry,
  initialServerNow,
  initialProjects,
  children,
}: {
  initialActiveEntry: ActiveTimerEntry | null;
  initialServerNow: string;
  initialProjects: TimerProjectOption[];
  children: React.ReactNode;
}) {
  const [activeEntry, setActiveEntry] = useState<ActiveTimerEntry | null>(initialActiveEntry);
  const [projects, setProjects] = useState<TimerProjectOption[]>(initialProjects);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [idleSecondsDetected, setIdleSecondsDetected] = useState<number | null>(null);

  const clockOffsetRef = useRef<number>(
    Date.now() - new Date(initialServerNow).getTime()
  );
  const lastActivityRef = useRef<number>(Date.now());
  const lastThrottleRef = useRef<number>(0);

  const computeElapsed = useCallback((entry: ActiveTimerEntry | null) => {
    if (!entry) return 0;
    const serverNowEstimate = Date.now() - clockOffsetRef.current;
    const startMs = new Date(entry.startTime).getTime();
    return Math.max(0, Math.floor((serverNowEstimate - startMs) / 1000));
  }, []);

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() =>
    computeElapsed(initialActiveEntry)
  );

  const notifyDataChanged = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const refreshTimer = useCallback(async () => {
    try {
      const res = await fetch("/api/timer/active", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.serverNow) {
        clockOffsetRef.current = Date.now() - new Date(data.serverNow).getTime();
      }
      setActiveEntry(data.activeEntry ?? null);
      setElapsedSeconds(computeElapsed(data.activeEntry ?? null));
    } catch {
      // ignore transient network errors on background sync
    }
  }, [computeElapsed]);

  const refreshProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/projects", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.projects)) {
        setProjects(
          data.projects.map(
            (p: {
              id: string;
              name: string;
              code: string | null;
              hourlyRateCents: number;
              currency: string;
              clientName: string;
              status: "ACTIVE" | "PAUSED" | "ARCHIVED";
            }) => ({
              id: p.id,
              name: p.name,
              code: p.code,
              hourlyRateCents: p.hourlyRateCents,
              currency: p.currency || "USD",
              clientName: p.clientName,
              status: p.status,
            })
          )
        );
      }
    } catch {
      // ignore
    }
  }, []);

  // Tick every second while active
  useEffect(() => {
    if (!activeEntry) {
      setElapsedSeconds(0);
      setIdleSecondsDetected(null);
      return;
    }
    lastActivityRef.current = Date.now();
    setElapsedSeconds(computeElapsed(activeEntry));
    const interval = setInterval(() => {
      setElapsedSeconds(computeElapsed(activeEntry));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeEntry, computeElapsed]);

  // Passive client-side idle detector (throttled every 15s, zero polling)
  useEffect(() => {
    if (!activeEntry) return;

    const recordActivity = () => {
      const now = Date.now();
      if (now - lastThrottleRef.current < 15_000) return;
      lastThrottleRef.current = now;

      const gapSeconds = Math.floor((now - lastActivityRef.current) / 1000);
      lastActivityRef.current = now;

      if (gapSeconds >= IDLE_THRESHOLD_SECONDS) {
        const runningElapsed = computeElapsed(activeEntry);
        const trimCandidate = Math.min(gapSeconds, Math.max(0, runningElapsed - 60));
        if (trimCandidate >= 60) {
          setIdleSecondsDetected(trimCandidate);
        }
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        lastThrottleRef.current = 0;
        recordActivity();
        void refreshTimer();
      }
    };

    const onFocus = () => {
      lastThrottleRef.current = 0;
      recordActivity();
      void refreshTimer();
    };

    window.addEventListener("pointerdown", recordActivity, { passive: true });
    window.addEventListener("keydown", recordActivity, { passive: true });
    window.addEventListener("mousemove", recordActivity, { passive: true });
    window.addEventListener("scroll", recordActivity, { passive: true });
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("pointerdown", recordActivity);
      window.removeEventListener("keydown", recordActivity);
      window.removeEventListener("mousemove", recordActivity);
      window.removeEventListener("scroll", recordActivity);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeEntry, computeElapsed, refreshTimer]);

  const startTimer = useCallback(
    async (projectId: string, description = "", billable = true): Promise<boolean> => {
      setBusy(true);
      setError(null);
      setIdleSecondsDetected(null);
      try {
        const res = await fetch("/api/timer/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId, description, billable }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error || "Unable to start timer");
          setBusy(false);
          return false;
        }
        if (data.serverNow) {
          clockOffsetRef.current = Date.now() - new Date(data.serverNow).getTime();
        }
        lastActivityRef.current = Date.now();
        setActiveEntry(data.activeEntry);
        setElapsedSeconds(0);
        notifyDataChanged();
        setBusy(false);
        return true;
      } catch {
        setError("Network error while starting timer");
        setBusy(false);
        return false;
      }
    },
    [notifyDataChanged]
  );

  const stopTimer = useCallback(
    async (description?: string, trimSeconds?: number): Promise<boolean> => {
      setBusy(true);
      setError(null);
      try {
        const payload: { description?: string; trimSeconds?: number } = {};
        if (description !== undefined) payload.description = description;
        if (trimSeconds && trimSeconds > 0) payload.trimSeconds = trimSeconds;

        const res = await fetch("/api/timer/stop", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.error || "Unable to stop timer");
          setBusy(false);
          return false;
        }
        setActiveEntry(null);
        setElapsedSeconds(0);
        setIdleSecondsDetected(null);
        notifyDataChanged();
        setBusy(false);
        return true;
      } catch {
        setError("Network error while stopping timer");
        setBusy(false);
        return false;
      }
    },
    [notifyDataChanged]
  );

  const updateActiveTimer = useCallback(
    async (payload: { description?: string; billable?: boolean; trimSeconds?: number }) => {
      try {
        const res = await fetch("/api/timer/active", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.serverNow) {
          clockOffsetRef.current = Date.now() - new Date(data.serverNow).getTime();
        }
        if (data.activeEntry) {
          setActiveEntry(data.activeEntry);
          setElapsedSeconds(computeElapsed(data.activeEntry));
        }
      } catch {
        // ignore background note save error
      }
    },
    [computeElapsed]
  );

  const keepIdleTime = useCallback(() => {
    setIdleSecondsDetected(null);
    lastActivityRef.current = Date.now();
  }, []);

  const discardIdleAndContinue = useCallback(async () => {
    if (!idleSecondsDetected) return;
    await updateActiveTimer({ trimSeconds: idleSecondsDetected });
    setIdleSecondsDetected(null);
    lastActivityRef.current = Date.now();
  }, [idleSecondsDetected, updateActiveTimer]);

  const discardIdleAndStop = useCallback(async () => {
    if (!idleSecondsDetected) return;
    await stopTimer(undefined, idleSecondsDetected);
  }, [idleSecondsDetected, stopTimer]);

  return (
    <TimerContext.Provider
      value={{
        activeEntry,
        elapsedSeconds,
        idleSecondsDetected,
        projects,
        busy,
        error,
        dataVersion,
        startTimer,
        stopTimer,
        updateActiveTimer,
        keepIdleTime,
        discardIdleAndContinue,
        discardIdleAndStop,
        refreshTimer,
        refreshProjects,
        notifyDataChanged,
        clearError: () => setError(null),
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) {
    throw new Error("useTimer must be used within TimerProvider");
  }
  return ctx;
}
