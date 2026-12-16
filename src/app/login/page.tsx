"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, Label } from "@/components/ui/primitives";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setSubmitting(false);
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error while signing in");
      setSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setDemoLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Demo workspace unavailable");
        setDemoLoading(false);
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error while opening demo");
      setDemoLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F4F4F5] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2.5 text-base font-semibold text-[#18181B]"
        >
          <span className="inline-block h-3.5 w-3.5 bg-[#18181B]" aria-hidden="true" />
          <span>Chronoquire</span>
        </Link>

        <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-7">
          <h1 className="text-xl font-semibold text-[#18181B]">Sign in</h1>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Enter your credentials to open your billing workspace.
          </p>

          {error && (
            <div className="mt-4 rounded-md border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#18181B]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@studio.com"
              />
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E4E4E7]" />
            <span className="text-xs text-[#71717A]">or</span>
            <div className="h-px flex-1 bg-[#E4E4E7]" />
          </div>

          <Button
            variant="secondary"
            onClick={handleDemoLogin}
            disabled={demoLoading}
            className="w-full"
          >
            {demoLoading ? "Opening demo..." : "Open demo workspace"}
          </Button>
          <p className="mt-2.5 text-center font-mono text-xs text-[#71717A]">
            demo@chronoquire.app / demo1234
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-[#52525B]">
          No account yet?{" "}
          <Link href="/signup" className="font-medium text-[#18181B] underline underline-offset-4">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
