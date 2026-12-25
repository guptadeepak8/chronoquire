import Link from "next/link";
import { ArrowRight, Coins, FileText, Globe, Lock } from "lucide-react";
import { DemoActionButton } from "@/components/landing/DemoActionButton";

const TRUST_SPECS = [
  {
    icon: Coins,
    label: "Integer-cent math",
    detail: "Exact half-up rounding",
  },
  {
    icon: Globe,
    label: "6 currencies (USD–INR)",
    detail: "Native per client",
  },
  {
    icon: Lock,
    label: "No client login",
    detail: "Clean public invoice links",
  },
  {
    icon: FileText,
    label: "CSV & A4 PDF export",
    detail: "Own your full ledger",
  },
] as const;

export function LandingHero({
  isAuthenticated,
  children,
}: {
  isAuthenticated: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-[#FBF9F5]">
      {/* Subtle architectural ledger grid with warm paper radial fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-ledger-grid opacity-85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FBF9F5]/40 via-[#FBF9F5]/80 to-[#FBF9F5]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(180,83,9,0.06),transparent_68%)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-18 sm:pb-24">
        {/* Editorial Hero Header */}
        <div className="mx-auto max-w-3xl text-center">
          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#E7E2D8] bg-[#FFFFFF]/90 px-3.5 py-1.5 text-xs font-medium text-[#4B4843] shadow-xs backdrop-blur-xs">
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#10B981]/60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
            </span>
            <span>
              Built for solo freelancers &amp; indie studios
              <span className="mx-1.5 text-[#C8BFB0]" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-[#111110]">0% invoice fees</span>
            </span>
          </div>

          {/* Monumental Headline */}
          <h1 className="mt-6 text-4xl font-semibold leading-[1.03] tracking-[-0.03em] text-[#111110] sm:text-6xl lg:text-[68px]">
            One precision ledger for{" "}
            <span className="font-editorial italic font-normal text-[#111110] text-[1.07em] tracking-[-0.01em]">
              solo
            </span>{" "}
            billable work.
          </h1>

          {/* Concise Punchy Subheadline */}
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#4B4843] sm:text-xl">
            Switch between client projects across currencies, lock every hourly rate in exact
            integer cents, mix hours with fixed milestones, and share clean client invoice links
            with your own pay button.
          </p>

          {/* Primary CTA Row */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {isAuthenticated ? (
              <Link
                href="/app"
                className="group inline-flex h-11 items-center gap-2 rounded-lg bg-[#111110] px-6 text-[15px] font-medium text-[#FAF8F4] shadow-[0_1px_2px_rgba(17,17,16,0.14)] transition-all duration-150 hover:bg-[#242320] active:translate-y-[0.5px]"
              >
                <span>Go to workspace</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <>
                <Link
                  href="/signup"
                  className="group inline-flex h-11 items-center gap-2 rounded-lg bg-[#111110] px-6 text-[15px] font-medium text-[#FAF8F4] shadow-[0_1px_2px_rgba(17,17,16,0.14)] transition-all duration-150 hover:bg-[#242320] active:translate-y-[0.5px]"
                >
                  <span>Create free account</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <DemoActionButton label="Try live workspace" variant="secondary" size="lg" />
              </>
            )}
          </div>

          {/* Pricing & Risk-Reversal Micro-Copy */}
          <p className="mt-4 text-xs font-medium tracking-[-0.005em] text-[#7C776E] sm:text-[13px]">
            Free for 2 active projects
            <span className="mx-1.5 text-[#C8BFB0]" aria-hidden="true">
              ·
            </span>
            Unlimited Solo for{" "}
            <span className="font-mono text-[#4B4843] tabular-nums">$3/mo ($29/yr)</span>
            <span className="mx-1.5 text-[#C8BFB0]" aria-hidden="true">
              ·
            </span>
            No card required
          </p>
        </div>

        {/* Compact Horizontal Trust & Spec Strip */}
        <div className="mx-auto mt-10 max-w-4xl">
          <div className="grid grid-cols-2 divide-y divide-[#E7E2D8] overflow-hidden rounded-xl border border-[#E7E2D8] bg-[#FFFFFF]/80 backdrop-blur-xs sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {TRUST_SPECS.map((spec, idx) => {
              const Icon = spec.icon;
              return (
                <div
                  key={spec.label}
                  className={`flex items-center gap-2.5 px-4 py-3 ${
                    idx % 2 === 1 ? "border-l border-[#E7E2D8] sm:border-l-0" : ""
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E7E2D8] bg-[#FBF9F5] text-[#111110]">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 text-left">
                    <div className="truncate text-xs font-semibold text-[#111110]">
                      {spec.label}
                    </div>
                    <div className="truncate text-[11px] text-[#7C776E]">{spec.detail}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Showcase Stage */}
        <div id="switchboard" className="mt-10 scroll-mt-24 sm:mt-12">
          <div className="rounded-2xl border border-[#DDD6C9] bg-[#F3EFE7]/75 p-2 shadow-instrument sm:p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 pt-1 pb-2.5 sm:px-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-[#10B981]" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#4B4843] uppercase">
                  Live Switchboard &amp; Ledger Preview
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#7C776E] tabular-nums">
                Interactive · Click projects to switch timers &amp; log sessions
              </span>
            </div>

            <div>{children}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
