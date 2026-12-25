"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { DemoActionButton } from "@/components/landing/DemoActionButton";

interface FaqItem {
  number: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    number: "01",
    question: "Do you take a percentage cut of my invoices?",
    answer:
      "Never. Chronoquire is a flat $29/year (or $3/month) on Solo with 0% commission on anything you bill. Every shareable invoice links straight to your own Stripe, PayPal, Wise, or UPI payment URL, so client payments settle directly to you with zero platform markup.",
  },
  {
    number: "02",
    question: "What happens to old invoices when I raise my hourly rate?",
    answer:
      "Your historical ledger stays completely untouched. Every time session locks an immutable hourly rate snapshot and client currency in integer cents when it begins, and invoiced entries freeze automatically. Raising a project's rate only applies to new sessions recorded afterward.",
  },
  {
    number: "03",
    question: "Do my clients need an account to view or print an invoice?",
    answer:
      "No. Each invoice generates a clean, token-protected public link that opens directly in any browser with itemized proof-of-work, your personal or company header, Tax ID, a print-ready A4 PDF view, and your own Pay Now button — zero sign-up required for accounts payable.",
  },
  {
    number: "04",
    question:
      "Can I mix tracked hours, fixed milestones, and expenses on one invoice?",
    answer:
      "Yes. Pull uninvoiced billable sessions for a client and add fixed-fee milestones, monthly retainers, or pass-through expenses (such as font licenses or infrastructure costs) onto the same invoice. All line items, taxes, and totals compute in exact integer cents.",
  },
  {
    number: "05",
    question: "What if I forget to stop my timer or refresh my browser?",
    answer:
      "Active timers write their start timestamp straight to the server, so your clock survives browser restarts, tab refreshes, and switching devices. If you step away for 15 minutes or longer, Chronoquire offers a 1-click idle trim before you commit the session.",
  },
  {
    number: "06",
    question: "Do I own my data if I decide to leave?",
    answer:
      "Completely. You can export filtered timesheets to clean CSV files and print or save A4 PDF copies of every invoice whenever you like — even on the Free plan. Your records are never locked behind an active subscription.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-t border-[#E7E2D8] bg-[#FBF9F5]"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-12 lg:gap-12">
        {/* Left editorial column */}
        <div className="lg:col-span-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#7C776E]">
            Questions
          </p>
          <h2
            id="faq-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl sm:leading-[1.12]"
          >
            Straight answers,{" "}
            <span className="font-editorial italic font-normal text-[#111110]">
              zero fine print.
            </span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#4B4843]">
            Prefer to inspect rate snapshots, multi-currency retainers, and
            shareable invoice links firsthand? Open the live demo workspace with
            preloaded client data — no signup needed.
          </p>
          <div className="mt-6">
            <DemoActionButton
              label="Open live demo workspace"
              variant="secondary"
              size="md"
              className="!rounded-lg !border-[#DDD6C9] !bg-[#FFFFFF] !text-[#111110] hover:!border-[#111110] hover:!bg-[#F5F1E8]"
            />
          </div>
        </div>

        {/* Right interactive accordion */}
        <div className="lg:col-span-8">
          <div className="divide-y divide-[#E7E2D8] overflow-hidden rounded-xl border border-[#E7E2D8] bg-[#FFFFFF] shadow-card-warm">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openIndex === index;
              const buttonId = `faq-trigger-${item.number}`;
              const panelId = `faq-panel-${item.number}`;

              return (
                <div key={item.number}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      className="flex w-full items-start justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#FBF9F5]/70 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#111110]"
                    >
                      <span className="flex items-baseline gap-3.5">
                        <span className="font-mono text-xs font-medium text-[#7C776E] tabular-nums">
                          {item.number}
                        </span>
                        <span className="text-[15px] font-semibold leading-snug text-[#111110]">
                          {item.question}
                        </span>
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`mt-0.5 h-4 w-4 shrink-0 text-[#7C776E] transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#111110]" : ""
                        }`}
                      />
                    </button>
                  </h3>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="px-6 pb-5 pl-[3.625rem]"
                  >
                    <p className="text-sm leading-relaxed text-[#4B4843]">
                      {item.answer}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
