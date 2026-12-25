"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

const FREE_FEATURES = [
  "Up to 2 active client projects with independent hourly rates",
  "Server-backed live timer across refreshes and devices",
  "Immutable hourly rate snapshots locked in integer cents",
  "Filtered CSV timesheet exports & print-ready A4 PDF invoices",
];

const SOLO_FEATURES = [
  "Unlimited clients, projects, and 6 billing currencies (USD, EUR, GBP, INR, CAD, AUD)",
  "Shareable client invoice links with 0% fee (Stripe, PayPal, Wise, UPI)",
  "Hybrid invoices mixing tracked hours, fixed milestones, and expenses",
  "Personal & company billing profiles, Tax ID, and overdue follow-up copy",
  "Monthly retainer hour caps and 1-click idle-timer trim",
];

export function PricingSection() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");

  const isYearly = billing === "yearly";

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="border-t border-[#E7E2D8] bg-[#FFFFFF]"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#7C776E]">
              Honest indie pricing
            </p>
            <h2
              id="pricing-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl sm:leading-[1.12]"
            >
              Priced for a team of{" "}
              <span className="font-editorial italic font-normal text-[#111110]">
                one.
              </span>
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#4B4843]">
              No per-seat bloat, no percentage cut on your invoices, export your
              entire ledger anytime.
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing interval"
            className="inline-flex items-center self-start rounded-lg border border-[#DDD6C9] bg-[#FBF9F5] p-1 text-sm sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={!isYearly}
              onClick={() => setBilling("monthly")}
              className={`rounded-md px-4 py-2 font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110] ${
                !isYearly
                  ? "bg-[#111110] text-[#FAF8F4]"
                  : "text-[#4B4843] hover:text-[#111110]"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              aria-pressed={isYearly}
              onClick={() => setBilling("yearly")}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110] ${
                isYearly
                  ? "bg-[#111110] text-[#FAF8F4]"
                  : "text-[#4B4843] hover:text-[#111110]"
              }`}
            >
              <span>Yearly</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                  isYearly
                    ? "border border-[#D97706]/40 bg-[#B45309]/30 text-[#FCD34D]"
                    : "border border-[#DDD6C9] bg-[#F5F1E8] text-[#B45309]"
                }`}
              >
                Save 19%
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {/* Free Tier */}
          <div className="flex flex-col justify-between rounded-xl border border-[#E7E2D8] bg-[#FBF9F5] p-8 shadow-card-warm">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-tight text-[#111110]">
                  Free
                </h3>
                <span className="rounded-full border border-[#E7E2D8] bg-[#FFFFFF] px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#7C776E]">
                  Core ledger
                </span>
              </div>

              <div className="mt-5 flex items-baseline gap-1.5 border-b border-[#E7E2D8] pb-6">
                <span className="font-mono text-4xl font-semibold tracking-tight text-[#111110] tabular-nums">
                  $0
                </span>
                <span className="text-sm text-[#7C776E]">/ month</span>
                <span className="ml-auto font-mono text-xs text-[#7C776E]">
                  No card required
                </span>
              </div>

              <p className="mt-5 text-sm text-[#4B4843]">
                Everything you need to run a disciplined billing ledger for your
                first two client engagements.
              </p>

              <ul className="mt-6 space-y-3.5 text-sm text-[#4B4843]">
                {FREE_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                      strokeWidth={2.25}
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-2">
              <Link
                href="/signup"
                className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-[#DDD6C9] bg-[#FFFFFF] px-5 text-sm font-medium text-[#111110] transition-colors hover:border-[#111110] hover:bg-[#F5F1E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110]"
              >
                Start free
              </Link>
            </div>
          </div>

          {/* Solo Tier */}
          <div className="flex flex-col justify-between rounded-xl border border-[#2C2A27] bg-[#111110] p-8 text-[#FAF8F4] shadow-instrument">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-tight text-[#FAF8F4]">
                  Solo
                </h3>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2C2A27] bg-[#1C1B19] px-3 py-0.5 font-mono text-[11px] font-medium tracking-wide text-[#FAF8F4]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#10B981]"
                  />
                  <span>Most popular</span>
                  <span aria-hidden="true" className="text-[#D97706]">
                    ·
                  </span>
                  <span className="text-[#D97706]">Solo</span>
                </span>
              </div>

              <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#2C2A27] pb-6">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-semibold tracking-tight text-[#FAF8F4] tabular-nums">
                    {isYearly ? "$29" : "$3"}
                  </span>
                  <span className="text-sm text-[#A8A29E]">
                    {isYearly ? "/ year" : "/ month"}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#A8A29E] tabular-nums">
                  {isYearly
                    ? "$2.42/mo billed annually"
                    : "$36/yr · or $29/yr annually"}
                </span>
              </div>

              <p className="mt-5 text-sm text-[#A8A29E]">
                The complete multi-currency instrument for independent
                engineers, designers, and fractional advisors.
              </p>

              <ul className="mt-6 space-y-3.5 text-sm text-[#FAF8F4]/90">
                {SOLO_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
                      strokeWidth={2.25}
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-2">
              <Link
                href="/signup"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#FAF8F4] px-5 text-sm font-semibold text-[#111110] transition-colors hover:bg-[#F5F1E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF8F4]"
              >
                <span>
                  {isYearly ? "Start Solo — $29/year" : "Start Solo — $3/month"}
                </span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Indie Fee Comparison Strip */}
        <div className="mt-8 flex flex-col gap-2.5 rounded-lg border border-[#E7E2D8] bg-[#FBF9F5] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 sm:items-center">
            <span
              aria-hidden="true"
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0D9488] sm:mt-0"
            />
            <p className="text-sm text-[#4B4843]">
              <span className="font-semibold text-[#111110]">
                Zero percentage cut:
              </span>{" "}
              bill{" "}
              <span className="font-mono font-medium text-[#111110] tabular-nums">
                $80,000/yr
              </span>{" "}
              and pay{" "}
              <span className="font-mono font-medium text-[#0D9488] tabular-nums">
                $29
              </span>{" "}
              total — never{" "}
              <span className="font-mono font-medium text-[#B45309] tabular-nums">
                $1,200+
              </span>{" "}
              in platform invoice fees.
            </p>
          </div>
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[#7C776E] tabular-nums">
            0.0% INVOICE FEE
          </span>
        </div>
      </div>
    </section>
  );
}
