"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  Printer,
  X,
} from "lucide-react";
import {
  calculateEarnedCents,
  calculateTaxCents,
  formatCurrency,
  formatRate,
  type CurrencyCode,
} from "@/lib/money";

type IssuerMode = "PERSONAL" | "COMPANY" | "BOTH";
type PaymentRail = "Stripe" | "Wise" | "PayPal" | "UPI";
type InvoiceStatus = "SENT" | "OVERDUE" | "PAID";

interface CurrencyPreset {
  code: CurrencyCode;
  rateCents: number;
  milestoneCents: number;
  expenseCents: number;
  taxLabel: string;
}

const CURRENCY_OPTIONS: CurrencyPreset[] = [
  {
    code: "USD",
    rateCents: 12500,
    milestoneCents: 40000,
    expenseCents: 3500,
    taxLabel: "Sales tax",
  },
  {
    code: "EUR",
    rateCents: 11500,
    milestoneCents: 35000,
    expenseCents: 2900,
    taxLabel: "VAT",
  },
  {
    code: "GBP",
    rateCents: 9800,
    milestoneCents: 30000,
    expenseCents: 2400,
    taxLabel: "VAT",
  },
  {
    code: "INR",
    rateCents: 450000,
    milestoneCents: 2500000,
    expenseCents: 180000,
    taxLabel: "GST",
  },
];

const PAYMENT_RAILS: PaymentRail[] = ["Stripe", "Wise", "PayPal", "UPI"];

const STATUS_OPTIONS: { id: InvoiceStatus; label: string }[] = [
  { id: "SENT", label: "Sent" },
  { id: "OVERDUE", label: "Overdue · 3d" },
  { id: "PAID", label: "Paid" },
];

const ISSUER_OPTIONS: { id: IssuerMode; label: string }[] = [
  { id: "PERSONAL", label: "Personal" },
  { id: "COMPANY", label: "Company" },
  { id: "BOTH", label: "Both" },
];

const SESSION_1_SECONDS = 12600; // 3.50h
const SESSION_2_SECONDS = 7200; // 2.00h
const TAX_RATE_BPS = 1000; // 10%

export function InvoiceShowcase() {
  const [issuerMode, setIssuerMode] = useState<IssuerMode>("COMPANY");
  const [currencyIdx, setCurrencyIdx] = useState<number>(1); // Default EUR
  const [paymentRail, setPaymentRail] = useState<PaymentRail>("Wise");
  const [status, setStatus] = useState<InvoiceStatus>("OVERDUE");
  const [includeTax, setIncludeTax] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [showReminderPreview, setShowReminderPreview] = useState<boolean>(false);
  const [actionHint, setActionHint] = useState<string | null>(null);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    };
  }, []);

  const cfg = CURRENCY_OPTIONS[currencyIdx];
  const session1Cents = calculateEarnedCents(SESSION_1_SECONDS, cfg.rateCents);
  const session2Cents = calculateEarnedCents(SESSION_2_SECONDS, cfg.rateCents);
  const subtotalCents =
    session1Cents + session2Cents + cfg.milestoneCents + cfg.expenseCents;
  const taxCents = calculateTaxCents(subtotalCents, includeTax ? TAX_RATE_BPS : 0);
  const totalCents = subtotalCents + taxCents;

  const formattedTotal = formatCurrency(totalCents, cfg.code);

  const issuerHeadline =
    issuerMode === "PERSONAL" ? "Alex Rivera" : "Rivera Technical Studio";
  const issuerSubline =
    issuerMode === "BOTH" ? "Alex Rivera · Principal Engineer" : null;

  const reminderMessage =
    status === "OVERDUE"
      ? `Hi Bramwell Architecture — quick reminder that INV-2026-003 (${formattedTotal}) is 3 days past due. View the itemized hours and pay directly via ${paymentRail}: https://chronoquire.app/i/a8f29c4e1b`
      : `Hi Bramwell Architecture — sharing INV-2026-003 (${formattedTotal}), due Oct 15, 2026. View the itemized proof-of-work and pay directly via ${paymentRail}: https://chronoquire.app/i/a8f29c4e1b`;

  function handleStatusChange(nextStatus: InvoiceStatus) {
    setStatus(nextStatus);
    if (nextStatus === "PAID") {
      setShowReminderPreview(false);
      setCopiedNotice(false);
    }
  }

  function handleCopyReminder() {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(reminderMessage).catch(() => {
        // Ignore clipboard permission errors in restricted contexts
      });
    }
    setCopiedNotice(true);
    setShowReminderPreview(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedNotice(false), 2400);
  }

  function triggerHint(message: string) {
    setActionHint(message);
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    hintTimerRef.current = setTimeout(() => setActionHint(null), 2600);
  }

  return (
    <section
      id="invoicing"
      className="border-t border-[#E7E2D8] bg-[#F5F1E8]/75"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Column: Editorial Headline & Interactive Control Stack */}
          <div className="space-y-6 lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[#7C776E] uppercase">
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full bg-[#B45309]"
                  aria-hidden="true"
                />
                <span>SHAREABLE CLIENT INVOICES</span>
              </div>

              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl sm:leading-[1.1]">
                Send one clean link.{" "}
                <span className="font-editorial italic font-normal">
                  Keep 100%
                </span>{" "}
                of your invoice.
              </h2>

              <p className="mt-4 text-[15px] leading-relaxed text-[#4B4843]">
                Combine tracked hours, fixed milestones, and reimbursable
                expenses on one architectural sheet. Clients inspect itemized
                proof-of-work with zero login and pay through your own payment
                link — 0% platform cut, ever.
              </p>
            </div>

            {/* Interactive Control Stack */}
            <div className="divide-y divide-[#E7E2D8] rounded-xl border border-[#DDD6C9] bg-[#FFFFFF] shadow-card-warm">
              {/* 1. Issuer Profile */}
              <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[11px] font-mono font-medium tracking-[0.12em] text-[#7C776E] uppercase">
                    Issuer profile
                  </div>
                  <div className="mt-0.5 text-xs text-[#4B4843]">
                    {issuerMode === "PERSONAL"
                      ? "Alex Rivera"
                      : issuerMode === "COMPANY"
                        ? "Rivera Technical Studio"
                        : "Studio + personal contact"}
                  </div>
                </div>
                <div
                  className="inline-flex self-start rounded-lg border border-[#E7E2D8] bg-[#FBF9F5] p-0.5 text-xs sm:self-auto"
                  role="group"
                  aria-label="Issuer profile"
                >
                  {ISSUER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIssuerMode(opt.id)}
                      aria-pressed={issuerMode === opt.id}
                      className={`rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer ${
                        issuerMode === opt.id
                          ? "bg-[#111110] text-[#FAF8F4] shadow-xs"
                          : "text-[#4B4843] hover:text-[#111110]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Client Currency */}
              <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[11px] font-mono font-medium tracking-[0.12em] text-[#7C776E] uppercase">
                    Client currency
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[#4B4843] tabular-nums">
                    Rate {formatRate(cfg.rateCents, cfg.code)}
                  </div>
                </div>
                <div
                  className="inline-flex self-start rounded-lg border border-[#E7E2D8] bg-[#FBF9F5] p-0.5 font-mono text-xs sm:self-auto"
                  role="group"
                  aria-label="Client currency"
                >
                  {CURRENCY_OPTIONS.map((opt, idx) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setCurrencyIdx(idx)}
                      aria-pressed={currencyIdx === idx}
                      className={`rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer ${
                        currencyIdx === idx
                          ? "bg-[#111110] text-[#FAF8F4] shadow-xs"
                          : "text-[#4B4843] hover:text-[#111110]"
                      }`}
                    >
                      {opt.code}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Payment Link Rail */}
              <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[11px] font-mono font-medium tracking-[0.12em] text-[#7C776E] uppercase">
                    Payment link rail
                  </div>
                  <div className="mt-0.5 text-xs text-[#4B4843]">
                    Bring your own checkout URL
                  </div>
                </div>
                <div
                  className="inline-flex flex-wrap self-start rounded-lg border border-[#E7E2D8] bg-[#FBF9F5] p-0.5 text-xs sm:self-auto"
                  role="group"
                  aria-label="Payment link rail"
                >
                  {PAYMENT_RAILS.map((rail) => (
                    <button
                      key={rail}
                      type="button"
                      onClick={() => setPaymentRail(rail)}
                      aria-pressed={paymentRail === rail}
                      className={`rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer ${
                        paymentRail === rail
                          ? "bg-[#111110] text-[#FAF8F4] shadow-xs"
                          : "text-[#4B4843] hover:text-[#111110]"
                      }`}
                    >
                      {rail}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Invoice Status Simulator */}
              <div className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[11px] font-mono font-medium tracking-[0.12em] text-[#7C776E] uppercase">
                    Invoice status
                  </div>
                  <div className="mt-0.5 text-xs text-[#4B4843]">
                    Simulate collection state
                  </div>
                </div>
                <div
                  className="inline-flex self-start rounded-lg border border-[#E7E2D8] bg-[#FBF9F5] p-0.5 text-xs sm:self-auto"
                  role="group"
                  aria-label="Invoice status simulator"
                >
                  {STATUS_OPTIONS.map((opt) => {
                    const isActive = status === opt.id;
                    let activeClasses = "bg-[#111110] text-[#FAF8F4] shadow-xs";
                    if (isActive && opt.id === "OVERDUE") {
                      activeClasses = "bg-[#B45309] text-[#FAF8F4] shadow-xs";
                    } else if (isActive && opt.id === "PAID") {
                      activeClasses = "bg-[#0D9488] text-[#FAF8F4] shadow-xs";
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleStatusChange(opt.id)}
                        aria-pressed={isActive}
                        className={`rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? activeClasses
                            : "text-[#4B4843] hover:text-[#111110]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Compact Metrics Row */}
            <dl className="grid grid-cols-2 gap-4 border-t border-[#DDD6C9] pt-5">
              <div>
                <dt className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#7C776E] uppercase">
                  Client view
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#111110]">
                  No login required
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#7C776E] uppercase">
                  Platform cut
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-[#0D9488] tabular-nums">
                  0% forever
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Column: Elevated Browser-Framed Public Invoice Sheet */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-[#DDD6C9] bg-[#FFFFFF] shadow-instrument">
              {/* Browser Address Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E7E2D8] bg-[#FBF9F5] px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="hidden items-center gap-1.5 sm:flex"
                    aria-hidden="true"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DDD6C9]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DDD6C9]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DDD6C9]" />
                  </div>
                  <div className="inline-flex min-w-0 items-center gap-1.5 rounded-md border border-[#E7E2D8] bg-[#FFFFFF] px-2.5 py-1 text-xs">
                    <Lock
                      className="h-3 w-3 shrink-0 text-[#0D9488]"
                      aria-hidden="true"
                    />
                    <span className="truncate font-mono text-[11px] text-[#4B4843]">
                      chronoquire.app/i/a8f29c4e1b
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Dynamic Status Badge */}
                  {status === "OVERDUE" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B45309]/25 bg-[#B45309]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] uppercase tabular-nums">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                      Overdue · 3d
                    </span>
                  )}
                  {status === "SENT" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6C9] bg-[#F5F1E8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#4B4843] uppercase">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#7C776E]" />
                      Sent
                    </span>
                  )}
                  {status === "PAID" && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0D9488]/25 bg-[#0D9488]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0D9488] uppercase">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                      Paid
                    </span>
                  )}

                  {/* Interactive Copy Reminder Button */}
                  {status !== "PAID" && (
                    <button
                      type="button"
                      onClick={handleCopyReminder}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        copiedNotice
                          ? "border-[#0D9488]/30 bg-[#0D9488]/10 text-[#0D9488]"
                          : "border-[#DDD6C9] bg-[#FFFFFF] text-[#111110] hover:border-[#111110]"
                      }`}
                    >
                      {copiedNotice ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[#7C776E]" aria-hidden="true" />
                          <span>Copy reminder</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Collapsible Auto-Generated Reminder Preview Strip */}
              {showReminderPreview && status !== "PAID" && (
                <div className="border-b border-[#E7E2D8] bg-[#F5F1E8]/80 px-4 py-3 sm:px-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#B45309] uppercase">
                        <span>Auto-drafted follow-up message</span>
                        <span className="text-[#7C776E]">· Ready to paste</span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#111110]">
                        &ldquo;{reminderMessage}&rdquo;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReminderPreview(false)}
                      aria-label="Close reminder preview"
                      className="rounded p-1 text-[#7C776E] hover:bg-[#E7E2D8]/60 hover:text-[#111110] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {/* Architectural Invoice Paper Body */}
              <div className="relative p-6 sm:p-8">
                {/* Top Header with Crisp 2px #111110 Rule */}
                <div className="flex flex-col justify-between gap-4 border-b-2 border-[#111110] pb-5 sm:flex-row sm:items-start">
                  <div>
                    <div className="text-lg font-semibold tracking-tight text-[#111110]">
                      {issuerHeadline}
                    </div>
                    {issuerSubline && (
                      <div className="mt-0.5 text-xs font-medium text-[#4B4843]">
                        {issuerSubline}
                      </div>
                    )}
                    <div className="mt-1.5 font-mono text-[11px] text-[#7C776E]">
                      Tax ID: EIN 84-2910442
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <span className="font-mono text-lg font-semibold tracking-tight text-[#111110] tabular-nums">
                        INV-2026-003
                      </span>
                      {status === "PAID" && (
                        <span className="inline-flex items-center gap-1 rounded border-2 border-[#0D9488] bg-[#0D9488]/5 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#0D9488] uppercase">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Paid in full
                        </span>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[#7C776E] tabular-nums">
                      {status === "PAID"
                        ? "Issued Oct 01 · Paid Oct 14, 2026"
                        : "Issued Oct 01 · Due Oct 15, 2026"}
                    </div>
                    <div className="mt-1 text-xs text-[#4B4843]">
                      <span className="text-[#7C776E]">Bill to:</span>{" "}
                      <span className="font-medium text-[#111110]">
                        Bramwell Architecture
                      </span>
                    </div>
                  </div>
                </div>

                {/* Hybrid Itemized Ledger Table */}
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E7E2D8] font-mono text-[11px] tracking-wider text-[#7C776E] uppercase">
                        <th className="py-2.5 pr-3 font-medium">Type</th>
                        <th className="py-2.5 pr-3 font-medium">Line item</th>
                        <th className="py-2.5 px-3 text-right font-medium">
                          Qty / Rate
                        </th>
                        <th className="py-2.5 pl-3 text-right font-medium">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E2D8]">
                      <tr>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span className="inline-flex rounded border border-[#E7E2D8] bg-[#F5F1E8] px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#4B4843] uppercase">
                            Hours
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-[13.5px] font-medium text-[#111110]">
                          Editorial grid layout &amp; archive filters
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-[#7C776E] tabular-nums whitespace-nowrap">
                          3.50h × {formatRate(cfg.rateCents, cfg.code)}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono text-[13.5px] font-medium text-[#111110] tabular-nums whitespace-nowrap">
                          {formatCurrency(session1Cents, cfg.code)}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span className="inline-flex rounded border border-[#E7E2D8] bg-[#F5F1E8] px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#4B4843] uppercase">
                            Hours
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-[13.5px] font-medium text-[#111110]">
                          Cache invalidation webhook
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-[#7C776E] tabular-nums whitespace-nowrap">
                          2.00h × {formatRate(cfg.rateCents, cfg.code)}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono text-[13.5px] font-medium text-[#111110] tabular-nums whitespace-nowrap">
                          {formatCurrency(session2Cents, cfg.code)}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span className="inline-flex rounded border border-[#0D9488]/20 bg-[#0D9488]/8 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#0D9488] uppercase">
                            Fixed
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-[13.5px] font-medium text-[#111110]">
                          CMS architecture setup milestone
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-[#7C776E] tabular-nums whitespace-nowrap">
                          1 × {formatCurrency(cfg.milestoneCents, cfg.code)}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono text-[13.5px] font-medium text-[#111110] tabular-nums whitespace-nowrap">
                          {formatCurrency(cfg.milestoneCents, cfg.code)}
                        </td>
                      </tr>

                      <tr>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <span className="inline-flex rounded border border-[#B45309]/20 bg-[#B45309]/8 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#B45309] uppercase">
                            Expense
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-[13.5px] font-medium text-[#111110]">
                          Staging CDN &amp; domain setup
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-[#7C776E] tabular-nums whitespace-nowrap">
                          1 × {formatCurrency(cfg.expenseCents, cfg.code)}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono text-[13.5px] font-medium text-[#111110] tabular-nums whitespace-nowrap">
                          {formatCurrency(cfg.expenseCents, cfg.code)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Subtotal + Toggleable 10% Tax Summary */}
                <div className="mt-4 flex flex-col justify-between gap-4 border-t border-[#E7E2D8] pt-4 sm:flex-row sm:items-end">
                  <button
                    type="button"
                    onClick={() => setIncludeTax((prev) => !prev)}
                    aria-pressed={includeTax}
                    className="inline-flex self-start items-center gap-2.5 rounded-lg border border-[#E7E2D8] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#4B4843] hover:border-[#DDD6C9] hover:text-[#111110] transition-colors cursor-pointer"
                  >
                    <span
                      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                        includeTax ? "bg-[#0D9488]" : "bg-[#DDD6C9]"
                      }`}
                      aria-hidden="true"
                    >
                      <span
                        className={`inline-block h-3 w-3 rounded-full bg-[#FFFFFF] transition-transform ${
                          includeTax ? "translate-x-3.5" : "translate-x-0.5"
                        }`}
                      />
                    </span>
                    <span>Include 10% {cfg.taxLabel}</span>
                  </button>

                  <div className="w-full space-y-1.5 text-xs sm:w-60">
                    <div className="flex items-center justify-between text-[#4B4843]">
                      <span>Subtotal</span>
                      <span className="font-mono font-medium text-[#111110] tabular-nums">
                        {formatCurrency(subtotalCents, cfg.code)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#7C776E]">
                      <span>
                        {includeTax
                          ? `${cfg.taxLabel} (10%)`
                          : `${cfg.taxLabel} (0% reverse-charge)`}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(taxCents, cfg.code)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t-2 border-[#111110] pt-5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {status === "PAID" ? (
                      <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#0D9488]/30 bg-[#0D9488]/10 px-4 text-xs font-semibold text-[#0D9488]">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Paid · Receipt ready</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          triggerHint(
                            `Redirects client straight to your ${paymentRail} link — 0% Chronoquire fee.`
                          )
                        }
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#111110] px-4 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#1C1B19] cursor-pointer"
                      >
                        <span className="tabular-nums">
                          Pay {formattedTotal} via {paymentRail}
                        </span>
                        <ExternalLink
                          className="h-3.5 w-3.5 text-[#A8A29E]"
                          aria-hidden="true"
                        />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        triggerHint(
                          "Clients can print or save an A4 PDF directly from the shared link."
                        )
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#DDD6C9] bg-[#FBF9F5] px-3 text-xs font-medium text-[#4B4843] transition-colors hover:border-[#111110] hover:text-[#111110] cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5 text-[#7C776E]" aria-hidden="true" />
                      <span>Print A4 PDF</span>
                    </button>
                  </div>

                  <div className="text-right tabular-nums">
                    <div className="font-mono text-[11px] tracking-wider text-[#7C776E] uppercase">
                      {status === "PAID"
                        ? `Amount paid (${cfg.code})`
                        : `Total (${cfg.code})`}
                    </div>
                    <div className="mt-0.5 font-mono text-2xl font-semibold tracking-tight text-[#111110]">
                      {formattedTotal}
                    </div>
                  </div>
                </div>

                {/* Subtle Interactive Footer Feedback */}
                {actionHint && (
                  <div
                    role="status"
                    className="mt-3 rounded-lg border border-[#E7E2D8] bg-[#FBF9F5] px-3 py-2 font-mono text-[11px] text-[#4B4843]"
                  >
                    {actionHint}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
