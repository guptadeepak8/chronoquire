"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";

const NAV_LINKS = [
  { label: "Switchboard", href: "#switchboard" },
  { label: "Workflow", href: "#workflow" },
  { label: "Invoicing", href: "#invoicing" },
  { label: "Precision", href: "#rates" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
] as const;

function ChronoquireMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-6 w-6 shrink-0"
    >
      <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#111110" />
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="5"
        stroke="#2C2A27"
        strokeWidth="1"
      />
      <circle cx="12" cy="12" r="6.75" stroke="#FAF8F4" strokeOpacity="0.28" strokeWidth="1" />
      {/* Cardinal precision ticks */}
      <line x1="12" y1="4.5" x2="12" y2="6.2" stroke="#FAF8F4" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="12" y1="17.8" x2="12" y2="19.5" stroke="#FAF8F4" strokeOpacity="0.45" strokeWidth="1.15" strokeLinecap="round" />
      <line x1="4.5" y1="12" x2="6.2" y2="12" stroke="#FAF8F4" strokeOpacity="0.45" strokeWidth="1.15" strokeLinecap="round" />
      <line x1="17.8" y1="12" x2="19.5" y2="12" stroke="#FAF8F4" strokeOpacity="0.45" strokeWidth="1.15" strokeLinecap="round" />
      {/* Ledger clock hands */}
      <path
        d="M12 7.8V12L15.1 13.7"
        stroke="#FAF8F4"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Emerald precision jewel */}
      <circle cx="12" cy="12" r="1.45" fill="#10B981" />
    </svg>
  );
}

export function LandingNav({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E2D8]/90 bg-[#FBF9F5]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8 lg:gap-10">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 text-[15.5px] font-semibold tracking-[-0.02em] text-[#111110]"
          >
            <ChronoquireMark />
            <span>Chronoquire</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-1.5 text-[13.5px] font-medium text-[#4B4843] transition-colors hover:bg-[#EFEAE0]/70 hover:text-[#111110]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <Link
              href="/app"
              className="group inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#111110] px-4 text-sm font-medium text-[#FAF8F4] shadow-[0_1px_2px_rgba(17,17,16,0.12)] transition-colors hover:bg-[#242320]"
            >
              <span>Open workspace</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium text-[#4B4843] transition-colors hover:bg-[#EFEAE0]/70 hover:text-[#111110]"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="group inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#111110] px-4 text-sm font-medium text-[#FAF8F4] shadow-[0_1px_2px_rgba(17,17,16,0.12)] transition-colors hover:bg-[#242320]"
              >
                <span>Start free</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="landing-mobile-nav"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E2D8] bg-[#FFFFFF]/80 text-[#111110] transition-colors hover:bg-[#FFFFFF] md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="landing-mobile-nav"
          className="border-t border-[#E7E2D8] bg-[#FBF9F5]/98 px-4 pt-3 pb-5 shadow-card-warm backdrop-blur-md md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#4B4843] transition-colors hover:bg-[#EFEAE0]/70 hover:text-[#111110]"
              >
                <span>{link.label}</span>
                <span className="font-mono text-[11px] text-[#7C776E]">↗</span>
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#E7E2D8] pt-4">
            {isAuthenticated ? (
              <Link
                href="/app"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#111110] px-4 text-sm font-medium text-[#FAF8F4] hover:bg-[#242320]"
              >
                <span>Open workspace</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#111110] px-4 text-sm font-medium text-[#FAF8F4] hover:bg-[#242320]"
                >
                  <span>Start free</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-[#DDD6C9] bg-[#FFFFFF] px-4 text-sm font-medium text-[#111110] hover:bg-[#FAF8F4]"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
