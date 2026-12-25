"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Loader2, Play } from "lucide-react";

type DemoButtonVariant = "primary" | "secondary" | "darkPrimary" | "darkSecondary";
type DemoButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<DemoButtonVariant, string> = {
  primary:
    "bg-[#111110] text-[#FAF8F4] border border-[#111110] shadow-[0_1px_2px_rgba(17,17,16,0.14)] hover:bg-[#242320] hover:border-[#242320] focus-visible:outline-[#111110]",
  secondary:
    "bg-[#FFFFFF] text-[#111110] border border-[#DDD6C9] shadow-[0_1px_2px_rgba(17,17,16,0.04)] hover:bg-[#FAF8F4] hover:border-[#BFB6A6] focus-visible:outline-[#111110]",
  darkPrimary:
    "bg-[#FAF8F4] text-[#111110] border border-[#FAF8F4] shadow-[0_1px_2px_rgba(0,0,0,0.22)] hover:bg-[#EEEAE0] hover:border-[#EEEAE0] focus-visible:outline-[#FAF8F4]",
  darkSecondary:
    "bg-[#1C1B19] text-[#FAF8F4] border border-[#2C2A27] hover:bg-[#262421] hover:border-[#44403A] focus-visible:outline-[#FAF8F4]",
};

const SIZE_CLASSES: Record<DemoButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-[15px]",
};

export function DemoActionButton({
  label = "Open demo workspace",
  variant = "secondary",
  size = "lg",
  className = "",
}: {
  label?: string;
  variant?: DemoButtonVariant;
  size?: DemoButtonSize;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDemo() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Unable to start demo session");
        setLoading(false);
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error while opening demo");
      setLoading(false);
    }
  }

  const isSecondary = variant === "secondary" || variant === "darkSecondary";
  const isDark = variant === "darkPrimary" || variant === "darkSecondary";

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={handleDemo}
        disabled={loading}
        className={`group inline-flex items-center justify-center gap-2 rounded-lg font-medium tracking-[-0.01em] whitespace-nowrap cursor-pointer transition-all duration-150 active:translate-y-[0.5px] disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin opacity-80" aria-hidden="true" />
        ) : isSecondary ? (
          <Play
            className="h-3.5 w-3.5 fill-current opacity-80 transition-transform duration-150 group-hover:scale-105"
            aria-hidden="true"
          />
        ) : null}
        <span>{loading ? "Opening workspace..." : label}</span>
        {!loading && !isSecondary && (
          <ArrowUpRight
            className="h-4 w-4 opacity-80 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        )}
      </button>
      {error && (
        <span
          role="alert"
          className={`mt-1.5 text-xs ${isDark ? "text-[#F59E0B]" : "text-[#B45309]"}`}
        >
          {error}
        </span>
      )}
    </div>
  );
}
