"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/primitives";

export function DemoActionButton({
  label = "Open demo workspace",
  variant = "secondary",
  size = "lg",
  className = "",
}: {
  label?: string;
  variant?: "primary" | "secondary" | "darkPrimary" | "darkSecondary";
  size?: "sm" | "md" | "lg";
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

  return (
    <div className="inline-flex flex-col items-start">
      <Button
        variant={variant}
        size={size}
        onClick={handleDemo}
        disabled={loading}
        className={className}
      >
        {loading ? "Opening workspace..." : label}
      </Button>
      {error && <span className="mt-1.5 text-xs text-[#52525B]">{error}</span>}
    </div>
  );
}
