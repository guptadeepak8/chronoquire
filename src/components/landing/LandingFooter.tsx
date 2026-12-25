import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DemoActionButton } from "@/components/landing/DemoActionButton";

const PRELOADED_PILLS = [
  "3 clients",
  "USD & EUR",
  "Retainer caps",
  "Public invoice link",
] as const;

const FOOTER_NAV_LINKS = [
  { label: "Switchboard", href: "#switchboard" },
  { label: "Workflow", href: "#workflow" },
  { label: "Invoicing", href: "#invoicing" },
  { label: "Rate Snapshots", href: "#rates" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
] as const;

const SUPPORTED_CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"] as const;

function FooterBrandMark() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
    >
      <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#111110" />
      <circle cx="12" cy="12" r="6.75" stroke="#FAF8F4" strokeOpacity="0.28" strokeWidth="1" />
      <line x1="12" y1="4.5" x2="12" y2="6.2" stroke="#FAF8F4" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="12" y1="17.8" x2="12" y2="19.5" stroke="#FAF8F4" strokeOpacity="0.45" strokeWidth="1.15" strokeLinecap="round" />
      <line x1="4.5" y1="12" x2="6.2" y2="12" stroke="#FAF8F4" strokeOpacity="0.45" strokeWidth="1.15" strokeLinecap="round" />
      <line x1="17.8" y1="12" x2="19.5" y2="12" stroke="#FAF8F4" strokeOpacity="0.45" strokeWidth="1.15" strokeLinecap="round" />
      <path
        d="M12 7.8V12L15.1 13.7"
        stroke="#FAF8F4"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.45" fill="#10B981" />
    </svg>
  );
}

export function LandingFooter({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <>
      {/* Dark Obsidian Closing CTA Band */}
      <section className="relative overflow-hidden border-t border-[#2C2A27] bg-[#111110] text-[#FAF8F4]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-ledger-grid-dark opacity-70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/4 h-72 w-[540px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.11),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 right-1/6 h-72 w-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(217,119,6,0.10),transparent_70%)]"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22">
          <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2C2A27] bg-[#1C1B19]/90 px-3 py-1 font-mono text-[11px] tracking-[0.12em] text-[#A8A29E] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                <span>Preloaded Sandbox Ready</span>
              </div>

              <h2 className="mt-5 text-3xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#FAF8F4] sm:text-5xl">
                Ready to bill with{" "}
                <span className="font-editorial italic font-normal text-[#FAF8F4] text-[1.08em] tracking-[-0.01em]">
                  Swiss-grade
                </span>{" "}
                clarity?
              </h2>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#A8A29E]">
                Step straight into a preloaded solo workspace with real client projects, locked
                rate snapshots, and a live shareable invoice link—before you even create an
                account.
              </p>

              {/* Preloaded Preview Pills */}
              <div className="mt-6 flex flex-wrap items-center gap-2">
                {PRELOADED_PILLS.map((pill) => (
                  <span
                    key={pill}
                    className="inline-flex items-center rounded-md border border-[#2C2A27] bg-[#1C1B19] px-2.5 py-1 font-mono text-xs text-[#D6D3CE]"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
              {isAuthenticated ? (
                <Link
                  href="/app"
                  className="group inline-flex h-11 items-center gap-2 rounded-lg bg-[#FAF8F4] px-6 text-[15px] font-medium text-[#111110] shadow-[0_1px_2px_rgba(0,0,0,0.22)] transition-colors hover:bg-[#EEEAE0]"
                >
                  <span>Open workspace</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="group inline-flex h-11 items-center gap-2 rounded-lg bg-[#FAF8F4] px-6 text-[15px] font-medium text-[#111110] shadow-[0_1px_2px_rgba(0,0,0,0.22)] transition-colors hover:bg-[#EEEAE0]"
                  >
                    <span>Start free</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                  <DemoActionButton
                    label="Try live workspace"
                    variant="darkSecondary"
                    size="lg"
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Structured Editorial Footer */}
      <footer className="border-t border-[#E7E2D8] bg-[#F3EFE7] text-[#4B4843]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Brand & Tagline */}
            <div className="md:col-span-5">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 text-[15.5px] font-semibold tracking-[-0.02em] text-[#111110]"
              >
                <FooterBrandMark />
                <span>Chronoquire</span>
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#4B4843]">
                Precision time tracking, integer-cent rate snapshots, and zero-fee shareable
                invoicing designed for solo freelancers and indie studios.
              </p>
            </div>

            {/* Product Navigation */}
            <div className="md:col-span-4">
              <h3 className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#7C776E] uppercase">
                Product
              </h3>
              <ul className="mt-3.5 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                {FOOTER_NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-[#4B4843] transition-colors hover:text-[#111110]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Account */}
            <div className="md:col-span-3">
              <h3 className="font-mono text-[11px] font-medium tracking-[0.12em] text-[#7C776E] uppercase">
                Account
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                {isAuthenticated ? (
                  <li>
                    <Link
                      href="/app"
                      className="font-medium text-[#111110] transition-colors hover:underline"
                    >
                      Open workspace
                    </Link>
                  </li>
                ) : (
                  <>
                    <li>
                      <Link
                        href="/login"
                        className="text-[#4B4843] transition-colors hover:text-[#111110]"
                      >
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/signup"
                        className="text-[#4B4843] transition-colors hover:text-[#111110]"
                      >
                        Create account
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          {/* Bottom Utility Bar */}
          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#E7E2D8] pt-6 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#7C776E] tabular-nums">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#7C776E]">
                Currencies:
              </span>
              <span className="text-[#4B4843]">{SUPPORTED_CURRENCIES.join(" · ")}</span>
            </div>

            <p className="text-xs text-[#7C776E] tabular-nums">
              © {new Date().getFullYear()} Chronoquire. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
