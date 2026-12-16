import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { DemoActionButton } from "@/components/landing/DemoActionButton";
import { WorkspacePreview } from "@/components/landing/WorkspacePreview";
import { InvoiceShowcase } from "@/components/landing/InvoiceShowcase";
import { PricingSection } from "@/components/landing/PricingSection";

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-[#F4F4F5] text-[#18181B]">
      {/* Navigation */}
      <header className="border-b border-[#E4E4E7] bg-[#FFFFFF]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-10">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-[#18181B]"
            >
              <span className="inline-block h-3.5 w-3.5 bg-[#18181B]" aria-hidden="true" />
              <span>Chronoquire</span>
            </Link>
            <nav className="hidden items-center gap-7 text-sm font-medium text-[#52525B] sm:flex">
              <a href="#workflow" className="hover:text-[#18181B]">
                Workflow
              </a>
              <a href="#invoicing" className="hover:text-[#18181B]">
                Invoicing
              </a>
              <a href="#rates" className="hover:text-[#18181B]">
                Rate Snapshots
              </a>
              <a href="#pricing" className="hover:text-[#18181B]">
                Pricing
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/app"
                className="inline-flex h-10 items-center rounded-md bg-[#18181B] px-4 text-sm font-medium text-[#FAFAFA] hover:bg-[#27272A]"
              >
                Open workspace
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center rounded-md px-3.5 text-sm font-medium text-[#3F3F46] hover:text-[#18181B]"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex h-10 items-center rounded-md bg-[#18181B] px-4 text-sm font-medium text-[#FAFAFA] hover:bg-[#27272A]"
                >
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-20">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-semibold tracking-tight text-[#18181B] sm:text-6xl sm:leading-[1.06]">
              One billing ledger for solo freelancers.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[#3F3F46] sm:text-xl">
              Switch between client projects at different hourly rates and currencies, lock every
              session&apos;s rate in integer cents, mix hours with fixed milestones, and share a
              clean invoice link with your own pay button.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              {user ? (
                <Link
                  href="/app"
                  className="inline-flex h-11 items-center rounded-md bg-[#18181B] px-6 text-[15px] font-medium text-[#FAFAFA] hover:bg-[#27272A]"
                >
                  Go to workspace
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="inline-flex h-11 items-center rounded-md bg-[#18181B] px-6 text-[15px] font-medium text-[#FAFAFA] hover:bg-[#27272A]"
                  >
                    Create account
                  </Link>
                  <DemoActionButton label="Open live demo" variant="secondary" size="lg" />
                </>
              )}
            </div>
            <p className="mt-3.5 text-sm text-[#71717A]">
              Free for 2 active projects, or $3/month ($29/year) for unlimited clients and projects.
            </p>
          </div>

          {/* Interactive Multi-Currency Switchboard & Ledger Preview */}
          <div className="mt-12 sm:mt-14">
            <WorkspacePreview />
          </div>
        </section>

        {/* Financial Loop Grid */}
        <section id="workflow" className="border-t border-[#E4E4E7] bg-[#FFFFFF]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="mb-10 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
                  From timer start to paid invoice
                </h2>
                <p className="mt-1.5 text-base text-[#52525B]">
                  Every step of a solo freelancer&apos;s billing cycle without spreadsheets or team
                  bloat.
                </p>
              </div>
              <span className="font-mono text-xs text-[#71717A] tabular-nums">
                USD · EUR · GBP · INR · CAD · AUD
              </span>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[#E4E4E7] border border-[#E4E4E7] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              <div className="p-6 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0">
                <div className="font-mono text-xs text-[#71717A] tabular-nums">01 · TRACK</div>
                <h3 className="mt-2.5 text-base font-semibold text-[#18181B]">
                  Switchboard &amp; idle trim
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#3F3F46]">
                  Start timestamps write straight to the server so active timers survive refreshes.
                  Step away for 15+ minutes and trim idle time in one click before saving.
                </p>
              </div>

              <div className="p-6 sm:border-b lg:border-b-0">
                <div className="font-mono text-xs text-[#71717A] tabular-nums">02 · PROTECT</div>
                <h3 className="mt-2.5 text-base font-semibold text-[#18181B]">
                  Rate locks &amp; retainers
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#3F3F46]">
                  Each logged session freezes its hourly rate snapshot and client currency. Track
                  monthly retainer hour caps live so you never miss unbilled overages.
                </p>
              </div>

              <div className="p-6 sm:border-r lg:border-r-0">
                <div className="font-mono text-xs text-[#71717A] tabular-nums">03 · INVOICE</div>
                <h3 className="mt-2.5 text-base font-semibold text-[#18181B]">
                  Hybrid hours &amp; milestones
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#3F3F46]">
                  Pull uninvoiced billable sessions by client and add fixed milestones or expenses
                  on the same invoice. Bill under your personal name, company name, or both.
                </p>
              </div>

              <div className="p-6">
                <div className="font-mono text-xs text-[#71717A] tabular-nums">04 · COLLECT</div>
                <h3 className="mt-2.5 text-base font-semibold text-[#18181B]">
                  Share link &amp; overdue tracking
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#3F3F46]">
                  Send a clean public link with itemized proof-of-work, PDF print, and your own
                  payment URL. Late invoices flag automatically with 1-click reminder email copy.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Shareable Invoice, Personal/Company & Multi-Currency Showcase */}
        <section id="invoicing" className="border-t border-[#E4E4E7] bg-[#F4F4F5]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <InvoiceShowcase />
          </div>
        </section>

        {/* Rate Snapshots & Cents Precision */}
        <section id="rates" className="border-t border-[#E4E4E7] bg-[#FFFFFF]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <h2 className="text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
                Raise your rate without corrupting past invoices
              </h2>
              <p className="mt-3.5 text-base leading-relaxed text-[#3F3F46]">
                Every time entry captures the project&apos;s hourly rate at the moment the session
                starts. Totals are calculated in integer cents using exact half-up rounding, and
                billed sessions lock automatically so historical records stay intact.
              </p>
              <dl className="mt-7 grid grid-cols-2 gap-5 border-t border-[#E4E4E7] pt-5 text-sm">
                <div>
                  <dt className="text-xs font-medium text-[#71717A] uppercase tracking-wider">
                    Currency math
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-[#18181B] tabular-nums">
                    Integer cents
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#71717A] uppercase tracking-wider">
                    Export ownership
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-[#18181B]">
                    Filtered CSV &amp; A4 PDF
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] bg-[#FAFAFA] px-5 py-3.5 text-sm">
                  <span className="font-semibold text-[#18181B]">
                    Patient Intake Portal — Kestrel Health
                  </span>
                  <span className="font-mono text-xs text-[#3F3F46] tabular-nums">
                    Current rate: $125/hr · 25h/mo retainer
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E4E4E7] text-xs text-[#52525B]">
                        <th className="px-5 py-3 font-medium">Period</th>
                        <th className="px-4 py-3 font-medium">Work logged</th>
                        <th className="px-4 py-3 font-medium text-right">Snapshot</th>
                        <th className="px-4 py-3 font-medium text-right">Hours</th>
                        <th className="px-5 py-3 font-medium text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E4E7]">
                      <tr>
                        <td className="px-5 py-3.5 text-xs text-[#71717A] tabular-nums whitespace-nowrap">
                          Q3 · Prior rate
                        </td>
                        <td className="px-4 py-3.5 text-[#18181B]">
                          Multi-step intake validation (INV-2026-002)
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-[#52525B] tabular-nums">
                          $110/hr
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-[#18181B] tabular-nums">
                          3.75h
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#18181B] tabular-nums">
                          $412.50
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3.5 text-xs text-[#71717A] tabular-nums whitespace-nowrap">
                          Q4 · New rate
                        </td>
                        <td className="px-4 py-3.5 text-[#18181B]">
                          Clinic scheduling conflict detection (Uninvoiced)
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-[#18181B] tabular-nums">
                          $125/hr
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-[#18181B] tabular-nums">
                          3.25h
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#18181B] tabular-nums">
                          $406.25
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <PricingSection />

        {/* Quiet Dark Graphite Closing Band */}
        <section className="border-t border-[#27272A] bg-[#18181B] text-[#FAFAFA]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold tracking-tight text-[#FAFAFA]">
                Try the workspace with preloaded client data.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                Test the live project switchboard, EUR + USD billing, monthly retainer tracking,
                and shareable client invoice links before creating an account.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {user ? (
                <Link
                  href="/app"
                  className="inline-flex h-11 items-center rounded-md bg-[#FAFAFA] px-6 text-[15px] font-medium text-[#18181B] hover:bg-[#E4E4E7]"
                >
                  Open workspace
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="inline-flex h-11 items-center rounded-md bg-[#FAFAFA] px-6 text-[15px] font-medium text-[#18181B] hover:bg-[#E4E4E7]"
                  >
                    Start free
                  </Link>
                  <DemoActionButton label="Open live demo" variant="darkSecondary" size="lg" />
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E4E7] bg-[#F4F4F5]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-9 text-sm text-[#52525B] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5 font-semibold text-[#18181B]">
            <span className="inline-block h-3 w-3 bg-[#18181B]" aria-hidden="true" />
            <span>Chronoquire</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-[#18181B]">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-[#18181B]">
              Create account
            </Link>
            <span className="text-xs text-[#71717A] tabular-nums">
              © {new Date().getFullYear()} Chronoquire
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
