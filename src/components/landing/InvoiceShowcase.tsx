"use client";

import { useState } from "react";
import { formatCurrency, formatRate, type CurrencyCode } from "@/lib/money";

type IssuerMode = "PERSONAL" | "COMPANY" | "BOTH";

const CURRENCY_OPTIONS: { code: CurrencyCode; rateCents: number; milestoneCents: number; expenseCents: number }[] = [
  { code: "USD", rateCents: 12500, milestoneCents: 40000, expenseCents: 3500 },
  { code: "EUR", rateCents: 11500, milestoneCents: 35000, expenseCents: 2900 },
  { code: "GBP", rateCents: 9800, milestoneCents: 30000, expenseCents: 2400 },
  { code: "INR", rateCents: 450000, milestoneCents: 2500000, expenseCents: 180000 },
];

export function InvoiceShowcase() {
  const [issuerMode, setIssuerMode] = useState<IssuerMode>("COMPANY");
  const [currencyIdx, setCurrencyIdx] = useState(1); // Default EUR to demonstrate multi-currency cleanly
  const [copiedNotice, setCopiedNotice] = useState(false);

  const cfg = CURRENCY_OPTIONS[currencyIdx];
  const session1Cents = Math.round(3.5 * cfg.rateCents);
  const session2Cents = Math.round(2.0 * cfg.rateCents);
  const totalCents = session1Cents + session2Cents + cfg.milestoneCents + cfg.expenseCents;

  const issuerHeadline =
    issuerMode === "PERSONAL" ? "Alex Rivera" : "Rivera Technical Studio";
  const issuerSubline = issuerMode === "BOTH" ? "Alex Rivera" : null;

  function handleSimulateCopy() {
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 1600);
  }

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
      {/* Left: Controls & Factual Explanation */}
      <div className="space-y-6 lg:col-span-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
            Send one clean link. Keep 100% of your invoice.
          </h2>
          <p className="mt-3.5 text-base leading-relaxed text-[#3F3F46]">
            Combine tracked hours, fixed milestones, and expenses on a single sheet. Share a
            read-only client link with your own Stripe, PayPal, Wise, or UPI payment URL attached —
            zero platform cut on your payouts.
          </p>
        </div>

        {/* Interactive Issuer Mode Switcher */}
        <div className="space-y-2 border-t border-[#E4E4E7] pt-5">
          <div className="text-xs font-medium tracking-wider text-[#52525B] uppercase">
            Bill as personal or company
          </div>
          <div className="inline-flex rounded-md border border-[#D4D4D8] bg-[#FAFAFA] p-1 text-xs">
            {(
              [
                { id: "PERSONAL", label: "Personal" },
                { id: "COMPANY", label: "Company" },
                { id: "BOTH", label: "Both" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setIssuerMode(opt.id)}
                className={`rounded px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  issuerMode === opt.id
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Currency Switcher */}
        <div className="space-y-2">
          <div className="text-xs font-medium tracking-wider text-[#52525B] uppercase">
            Per-client currency
          </div>
          <div className="inline-flex rounded-md border border-[#D4D4D8] bg-[#FAFAFA] p-1 text-xs font-mono">
            {CURRENCY_OPTIONS.map((opt, idx) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setCurrencyIdx(idx)}
                className={`rounded px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  currencyIdx === idx
                    ? "bg-[#18181B] text-[#FAFAFA]"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                {opt.code}
              </button>
            ))}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4 border-t border-[#E4E4E7] pt-5 text-sm">
          <div>
            <dt className="text-xs font-medium text-[#71717A] uppercase tracking-wider">
              Client view
            </dt>
            <dd className="mt-1 font-semibold text-[#18181B]">No login required</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#71717A] uppercase tracking-wider">
              Invoice fees
            </dt>
            <dd className="mt-1 font-semibold text-[#18181B] tabular-nums">0% platform cut</dd>
          </div>
        </dl>
      </div>

      {/* Right: Interactive Shareable Client Invoice Preview */}
      <div className="overflow-hidden rounded-md border border-[#D4D4D8] bg-[#FFFFFF] lg:col-span-7">
        {/* Simulated Browser / Client Link Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2.5 text-xs">
          <span className="font-mono text-[#52525B]">
            chronoquire.app/i/a8f29c4e1b...
          </span>
          <div className="flex items-center gap-2">
            <span className="border-b-2 border-[#18181B] bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#18181B] uppercase tabular-nums">
              Overdue · 3d
            </span>
            <button
              type="button"
              onClick={handleSimulateCopy}
              className="rounded border border-[#D4D4D8] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#18181B] hover:border-[#18181B] cursor-pointer"
            >
              {copiedNotice ? "Reminder copied" : "Copy reminder"}
            </button>
          </div>
        </div>

        {/* Mini Architectural Invoice Sheet */}
        <div className="p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-4 border-b-2 border-[#18181B] pb-5 sm:flex-row">
            <div>
              <div className="text-base font-semibold text-[#18181B]">{issuerHeadline}</div>
              {issuerSubline && (
                <div className="text-xs text-[#52525B]">{issuerSubline}</div>
              )}
              <div className="mt-1 font-mono text-xs text-[#71717A]">Tax ID: EIN 84-2910442</div>
            </div>
            <div className="sm:text-right">
              <div className="font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                INV-2026-003
              </div>
              <div className="mt-0.5 text-xs text-[#52525B]">
                Bill to: Bramwell Architecture ({cfg.code})
              </div>
            </div>
          </div>

          {/* Mixed Tracked Hours + Fixed Milestone + Expense */}
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] text-xs text-[#52525B]">
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Line item</th>
                  <th className="py-2 px-3 font-medium text-right">Qty / Rate</th>
                  <th className="py-2 pl-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                <tr>
                  <td className="py-2.5 pr-3 font-mono text-xs text-[#71717A] uppercase whitespace-nowrap">
                    Hours
                  </td>
                  <td className="py-2.5 pr-3 text-[#18181B]">
                    Editorial grid layout &amp; archive filters
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                    3.50h × {formatRate(cfg.rateCents, cfg.code)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono font-medium text-[#18181B] tabular-nums whitespace-nowrap">
                    {formatCurrency(session1Cents, cfg.code)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-mono text-xs text-[#71717A] uppercase whitespace-nowrap">
                    Hours
                  </td>
                  <td className="py-2.5 pr-3 text-[#18181B]">
                    Cache invalidation webhook
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                    2.00h × {formatRate(cfg.rateCents, cfg.code)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono font-medium text-[#18181B] tabular-nums whitespace-nowrap">
                    {formatCurrency(session2Cents, cfg.code)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-mono text-xs text-[#52525B] uppercase whitespace-nowrap">
                    Fixed
                  </td>
                  <td className="py-2.5 pr-3 text-[#18181B]">
                    CMS architecture setup milestone
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                    1 × {formatCurrency(cfg.milestoneCents, cfg.code)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono font-medium text-[#18181B] tabular-nums whitespace-nowrap">
                    {formatCurrency(cfg.milestoneCents, cfg.code)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-mono text-xs text-[#52525B] uppercase whitespace-nowrap">
                    Expense
                  </td>
                  <td className="py-2.5 pr-3 text-[#18181B]">
                    Staging CDN &amp; domain setup
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                    1 × {formatCurrency(cfg.expenseCents, cfg.code)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono font-medium text-[#18181B] tabular-nums whitespace-nowrap">
                    {formatCurrency(cfg.expenseCents, cfg.code)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Bottom Pay Button + Total */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#18181B] pt-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 items-center rounded-md bg-[#18181B] px-4 text-xs font-medium text-[#FAFAFA]">
                Pay {formatCurrency(totalCents, cfg.code)} online
              </span>
              <span className="hidden font-mono text-[11px] text-[#71717A] sm:inline">
                Stripe · PayPal · Wise · UPI
              </span>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-xs text-[#71717A]">Total ({cfg.code})</div>
              <div className="font-mono text-xl font-semibold text-[#18181B]">
                {formatCurrency(totalCents, cfg.code)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
