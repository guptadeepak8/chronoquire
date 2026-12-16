"use client";

import { useState } from "react";
import Link from "next/link";

export function PricingSection() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");

  return (
    <section id="pricing" className="border-t border-[#E4E4E7] bg-[#FFFFFF]">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
              Pricing
            </h2>
            <p className="mt-1.5 text-base text-[#52525B]">
              Built to stay lean for solo freelancers. No per-seat bloat, export your data anytime.
            </p>
          </div>

          <div className="inline-flex self-start rounded-md border border-[#D4D4D8] bg-[#FAFAFA] p-1 text-sm sm:self-auto">
            <button
              type="button"
              onClick={() => setBilling("monthly")}
              className={`rounded px-3.5 py-1.5 font-medium transition-colors cursor-pointer ${
                billing === "monthly"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBilling("yearly")}
              className={`rounded px-3.5 py-1.5 font-medium transition-colors cursor-pointer ${
                billing === "yearly"
                  ? "bg-[#18181B] text-[#FAFAFA]"
                  : "text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              Yearly
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Free Tier */}
          <div className="flex flex-col justify-between rounded-md border border-[#E4E4E7] bg-[#FAFAFA] p-7">
            <div>
              <div className="flex items-baseline justify-between border-b border-[#E4E4E7] pb-5">
                <div>
                  <h3 className="text-lg font-semibold text-[#18181B]">Free</h3>
                  <p className="mt-0.5 text-xs text-[#71717A]">For getting started with core tracking</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-semibold text-[#18181B] tabular-nums">
                    $0
                    <span className="text-sm font-normal text-[#71717A]"> / month</span>
                  </div>
                </div>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-[#3F3F46]">
                <li>Up to 2 active client projects with independent rates</li>
                <li>Server-backed live timer across refreshes and devices</li>
                <li>Immutable hourly rate snapshots on every session</li>
                <li>CSV timesheet export and print-ready PDF invoices</li>
              </ul>
            </div>
            <div className="mt-8">
              <Link
                href="/signup"
                className="inline-flex h-10 w-full items-center justify-center rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] hover:border-[#18181B] hover:bg-[#FAFAFA]"
              >
                Start free
              </Link>
            </div>
          </div>

          {/* Solo Tier */}
          <div className="flex flex-col justify-between rounded-md border-2 border-[#18181B] bg-[#FFFFFF] p-7">
            <div>
              <div className="flex items-baseline justify-between border-b border-[#E4E4E7] pb-5">
                <div>
                  <h3 className="text-lg font-semibold text-[#18181B]">Solo</h3>
                  <p className="mt-0.5 text-xs text-[#71717A]">
                    {billing === "yearly"
                      ? "$2.42/mo billed annually ($29/yr)"
                      : "Or $29/year billed annually"}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-semibold text-[#18181B] tabular-nums">
                    {billing === "yearly" ? "$29" : "$3"}
                    <span className="text-sm font-normal text-[#71717A]">
                      {billing === "yearly" ? " / year" : " / month"}
                    </span>
                  </div>
                </div>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-[#3F3F46]">
                <li>Unlimited clients, projects, and multi-currency billing (USD, EUR, GBP, INR, CAD, AUD)</li>
                <li>Shareable client invoice links with your own Pay Now link (Stripe, PayPal, Wise, UPI)</li>
                <li>Hybrid invoices combining tracked hours, fixed milestones, and expenses</li>
                <li>Personal &amp; company billing profiles, Tax ID, and automatic overdue follow-up copy</li>
                <li>Monthly retainer hour caps, idle-timer trim, CSV exports, and print-ready PDFs</li>
              </ul>
            </div>
            <div className="mt-8">
              <Link
                href="/signup"
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#18181B] px-4 text-sm font-medium text-[#FAFAFA] hover:bg-[#27272A]"
              >
                {billing === "yearly" ? "Start Solo — $29/year" : "Start Solo — $3/month"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
