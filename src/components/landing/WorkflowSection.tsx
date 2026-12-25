import {
  ArrowRight,
  Bell,
  Check,
  FileText,
  Link2,
  Lock,
  Minus,
  Scissors,
  ShieldCheck,
  Timer,
} from "lucide-react";

const CURRENCIES = [
  { code: "USD", symbol: "$" },
  { code: "EUR", symbol: "€" },
  { code: "GBP", symbol: "£" },
  { code: "INR", symbol: "₹" },
  { code: "CAD", symbol: "CA$" },
  { code: "AUD", symbol: "A$" },
] as const;

interface ComparisonRow {
  feature: string;
  spreadsheets: { label: string; positive?: boolean };
  agency: { label: string; positive?: boolean };
  chronoquire: { label: string };
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    feature: "Rate snapshot locking",
    spreadsheets: { label: "Manual formula edits" },
    agency: { label: "Retroactive overwrites" },
    chronoquire: { label: "Immutable per-session lock" },
  },
  {
    feature: "Invoice platform fees",
    spreadsheets: { label: "0%, manual formatting" },
    agency: { label: "1%–3% payment cut" },
    chronoquire: { label: "0% · Your own pay link" },
  },
  {
    feature: "Client login required",
    spreadsheets: { label: "Static PDF attachments" },
    agency: { label: "Portal account wall" },
    chronoquire: { label: "No login · Clean public link" },
  },
  {
    feature: "Multi-currency & hybrid milestones",
    spreadsheets: { label: "Fragile FX workbooks" },
    agency: { label: "Gated to higher tiers" },
    chronoquire: { label: "6 currencies + fixed + expenses" },
  },
];

export function WorkflowSection() {
  return (
    <section
      id="workflow"
      className="border-y border-[#E7E2D8] bg-[#FFFFFF]"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        {/* Editorial Section Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.14em] text-[#7C776E] uppercase">
              <span
                className="inline-block h-1.5 w-1.5 rounded-full bg-[#0D9488]"
                aria-hidden="true"
              />
              THE BILLING LOOP
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl sm:leading-[1.1]">
              From timer start to{" "}
              <span className="font-editorial text-[1.12em] font-normal italic text-[#111110]">
                paid invoice.
              </span>
            </h2>
            <p className="mt-3.5 text-base leading-relaxed text-[#4B4843]">
              Four tightly coupled instruments covering every step of a solo
              freelancer&apos;s billing cycle — no spreadsheet copy-paste, no
              50-seat agency bloat.
            </p>
          </div>

          {/* Supported Currencies Strip */}
          <div className="flex flex-col gap-2 lg:items-end">
            <span className="font-mono text-[11px] tracking-[0.1em] text-[#7C776E] uppercase">
              Native multi-currency ledgers
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              aria-label="Supported currencies"
            >
              {CURRENCIES.map((c) => (
                <span
                  key={c.code}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E7E2D8] bg-[#FBF9F5] px-2.5 py-1 font-mono text-xs text-[#4B4843] tabular-nums"
                >
                  <span className="text-[#7C776E]">{c.symbol}</span>
                  <span className="font-medium text-[#111110]">{c.code}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Architectural 2x2 Bento Grid */}
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* 01 · TRACK */}
          <article className="flex flex-col justify-between rounded-xl border border-[#E7E2D8] bg-[#FBF9F5] p-6 shadow-card-warm sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#7C776E] uppercase tabular-nums">
                  01 · TRACK
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2D8] bg-[#FFFFFF] text-[#111110]">
                  <Timer className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-[#111110]">
                Switchboard &amp; idle trim
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B4843]">
                Start timestamps write directly to the server so active timers
                survive refreshes and browser restarts. Step away for a coffee
                and trim idle minutes in one click before saving.
              </p>
            </div>

            {/* Mini UI Vignette: Dark instrument timer pill + idle trim */}
            <div className="mt-6 rounded-lg border border-[#2C2A27] bg-[#111110] p-4 text-[#FAF8F4]">
              <div className="flex items-center justify-between text-[11px] text-[#A8A29E]">
                <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider">
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full bg-[#10B981]"
                    aria-hidden="true"
                  />
                  Server-backed timer
                </span>
                <span className="font-mono text-[#A8A29E] tabular-nums">
                  1-click trim
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                <span className="rounded-md border border-[#2C2A27] bg-[#1C1B19] px-2.5 py-1.5 text-[#A8A29E] line-through decoration-[#7C776E]">
                  01:42:10
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-[#7C776E]"
                  aria-hidden="true"
                />
                <span className="inline-flex items-center gap-1 rounded-md border border-[#D97706]/35 bg-[#D97706]/15 px-2.5 py-1.5 text-[#FBBF24]">
                  <Scissors className="h-3 w-3 shrink-0" aria-hidden="true" />
                  -15m idle trimmed
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-[#7C776E]"
                  aria-hidden="true"
                />
                <span className="rounded-md border border-[#10B981]/35 bg-[#10B981]/15 px-2.5 py-1.5 font-semibold text-[#34D399]">
                  01:27:10
                </span>
              </div>
            </div>
          </article>

          {/* 02 · PROTECT */}
          <article className="flex flex-col justify-between rounded-xl border border-[#E7E2D8] bg-[#FBF9F5] p-6 shadow-card-warm sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#7C776E] uppercase tabular-nums">
                  02 · PROTECT
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2D8] bg-[#FFFFFF] text-[#111110]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-[#111110]">
                Rate locks &amp; retainers
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B4843]">
                Freeze hourly rate and client currency per session the instant
                you press start. Watch monthly retainer caps live so unbilled
                overages never slip past unnoticed.
              </p>
            </div>

            {/* Mini UI Vignette: Retainer meter + Rate locked chip */}
            <div className="mt-6 rounded-lg border border-[#E7E2D8] bg-[#FFFFFF] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-[#111110] tabular-nums">
                  18.8h / 25h{" "}
                  <span className="text-[#B45309]">· 75%</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E7E2D8] bg-[#F5F1E8] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#111110] tabular-nums">
                  <Lock
                    className="h-3 w-3 text-[#0D9488]"
                    aria-hidden="true"
                  />
                  Rate locked $125/hr
                </span>
              </div>

              <div className="mt-3">
                <div
                  className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#F5F1E8]"
                  role="img"
                  aria-label="Retainer usage at 75 percent, 18.8 of 25 hours"
                >
                  <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-[#0D9488] via-[#0D9488] to-[#D97706]" />
                  <span
                    className="absolute top-0 bottom-0 left-[75%] w-0.5 bg-[#B45309]"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[#7C776E] tabular-nums">
                  <span>Monthly retainer cap</span>
                  <span className="font-medium text-[#B45309]">
                    6.2h remaining · Threshold alert
                  </span>
                </div>
              </div>
            </div>
          </article>

          {/* 03 · INVOICE */}
          <article className="flex flex-col justify-between rounded-xl border border-[#E7E2D8] bg-[#FBF9F5] p-6 shadow-card-warm sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#7C776E] uppercase tabular-nums">
                  03 · INVOICE
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2D8] bg-[#FFFFFF] text-[#111110]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-[#111110]">
                Hybrid hours &amp; milestones
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B4843]">
                Pull uninvoiced sessions by client, mix in fixed-fee milestones
                and pass-through expenses on one sheet, and bill under your
                personal name, company entity, or both.
              </p>
            </div>

            {/* Mini UI Vignette: Compact hybrid line items */}
            <div className="mt-6 overflow-hidden rounded-lg border border-[#E7E2D8] bg-[#FFFFFF]">
              <div className="divide-y divide-[#E7E2D8] text-xs">
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded bg-[#F5F1E8] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#4B4843] uppercase">
                      Hours
                    </span>
                    <span className="truncate text-[#4B4843]">
                      5.50h @ $125/hr
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#111110] tabular-nums">
                    $687.50
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded bg-[#0D9488]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#0D9488] uppercase">
                      Fixed
                    </span>
                    <span className="truncate text-[#4B4843]">
                      Architecture milestone
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#111110] tabular-nums">
                    $400.00
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded bg-[#D97706]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#B45309] uppercase">
                      Expense
                    </span>
                    <span className="truncate text-[#4B4843]">
                      SSL &amp; font license
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-[#111110] tabular-nums">
                    $35.00
                  </span>
                </div>
              </div>
            </div>
          </article>

          {/* 04 · COLLECT */}
          <article className="flex flex-col justify-between rounded-xl border border-[#E7E2D8] bg-[#FBF9F5] p-6 shadow-card-warm sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#7C776E] uppercase tabular-nums">
                  04 · COLLECT
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2D8] bg-[#FFFFFF] text-[#111110]">
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-[#111110]">
                Share link &amp; overdue tracking
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B4843]">
                Send a public client link with itemized proof-of-work, A4 PDF
                print, and your own Stripe, Wise, or bank pay button. Overdue
                invoices flag automatically with 1-click reminder copy.
              </p>
            </div>

            {/* Mini UI Vignette: Public share bar + 0% fee & Reminder ready tags */}
            <div className="mt-6 rounded-lg border border-[#E7E2D8] bg-[#FFFFFF] p-4">
              <div className="flex items-center justify-between gap-2 rounded-md border border-[#E7E2D8] bg-[#FBF9F5] px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Link2
                    className="h-3.5 w-3.5 shrink-0 text-[#7C776E]"
                    aria-hidden="true"
                  />
                  <span className="truncate font-mono text-xs text-[#111110]">
                    chronoquire.app/i/a8f2...
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[10px] font-medium text-[#7C776E] uppercase">
                  Public
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#0D9488]/25 bg-[#0D9488]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#0D9488]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    0% fee
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#B45309]">
                    <Bell className="h-3 w-3" aria-hidden="true" />
                    Reminder ready
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#7C776E]">
                  A4 PDF + Pay link
                </span>
              </div>
            </div>
          </article>
        </div>

        {/* Why Solo Freelancers Switch Comparison Strip */}
        <div className="mt-14">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#7C776E] uppercase">
                WHY SOLO FREELANCERS SWITCH
              </span>
              <h3 className="mt-1.5 text-xl font-semibold tracking-tight text-[#111110]">
                Built for one independent ledger, not enterprise seat bloat.
              </h3>
            </div>
            <span className="font-mono text-xs text-[#7C776E]">
              Side-by-side comparison
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#DDD6C9] bg-[#FFFFFF] shadow-card-warm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E7E2D8] bg-[#FBF9F5]">
                    <th className="w-[28%] px-5 py-4 font-mono text-[11px] font-medium tracking-[0.1em] text-[#7C776E] uppercase">
                      Capability
                    </th>
                    <th className="w-[23%] px-4 py-4">
                      <div className="font-semibold text-[#4B4843]">
                        Spreadsheets
                      </div>
                      <div className="font-mono text-[11px] font-normal text-[#7C776E]">
                        Free · DIY formulas
                      </div>
                    </th>
                    <th className="w-[23%] px-4 py-4">
                      <div className="font-semibold text-[#4B4843]">
                        Agency Trackers
                      </div>
                      <div className="font-mono text-[11px] font-normal text-[#7C776E] tabular-nums">
                        $15–$29/seat
                      </div>
                    </th>
                    <th className="w-[26%] border-l border-[#E7E2D8] bg-[#111110] px-5 py-4 text-[#FAF8F4]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#FAF8F4]">
                          Chronoquire Solo
                        </span>
                        <span className="rounded-full bg-[#10B981]/20 px-2 py-0.5 font-mono text-[11px] font-medium text-[#34D399] tabular-nums">
                          $3/mo
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] font-normal text-[#A8A29E]">
                        Precision billing ledger
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E2D8]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="align-middle">
                      <td className="px-5 py-3.5 font-medium text-[#111110]">
                        {row.feature}
                      </td>
                      <td className="px-4 py-3.5 text-[#7C776E]">
                        <div className="inline-flex items-center gap-2">
                          <Minus
                            className="h-3.5 w-3.5 shrink-0 text-[#A8A29E]"
                            aria-hidden="true"
                          />
                          <span className="text-xs sm:text-[13px]">
                            {row.spreadsheets.label}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#7C776E]">
                        <div className="inline-flex items-center gap-2">
                          <Minus
                            className="h-3.5 w-3.5 shrink-0 text-[#A8A29E]"
                            aria-hidden="true"
                          />
                          <span className="text-xs sm:text-[13px]">
                            {row.agency.label}
                          </span>
                        </div>
                      </td>
                      <td className="border-l border-[#E7E2D8] bg-[#FBF9F5] px-5 py-3.5 text-[#111110]">
                        <div className="inline-flex items-center gap-2 font-medium">
                          <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0D9488]/15 text-[#0D9488]">
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </span>
                          <span className="text-xs sm:text-[13px]">
                            {row.chronoquire.label}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
