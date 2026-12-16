"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, Label } from "@/components/ui/primitives";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, businessName, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Account creation failed");
        setSubmitting(false);
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError("Network error while creating account");
      setSubmitting(false);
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
          <h1 className="text-xl font-semibold text-[#18181B]">Create account</h1>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Set up your freelance billing workspace.
          </p>

          {error && (
            <div className="mt-4 rounded-md border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#18181B]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
              />
            </div>

            <div>
              <Label htmlFor="businessName">Business name (for invoices)</Label>
              <Input
                id="businessName"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Rivera Technical Studio"
              />
            </div>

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
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Creating account..." : "Create account"}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-[#52525B]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[#18181B] underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
