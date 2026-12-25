interface PracticeTestimonial {
  index: string;
  monogram: string;
  avatarTone: "obsidian" | "paper" | "charcoal";
  name: string;
  role: string;
  currencies: string;
  workflowTag: string;
  quote: string;
}

const PRACTICES: PracticeTestimonial[] = [
  {
    index: "01",
    monogram: "MK",
    avatarTone: "obsidian",
    name: "Maren Keller",
    role: "Principal Product Engineer",
    currencies: "USD + EUR",
    workflowTag: "Dual retainers · Rate snapshots",
    quote:
      "I switch between a US SaaS retainer and a Berlin product sprint all week. When I bumped my rate in Q4, every Q3 session stayed locked to its original snapshot — not a single historical invoice shifted by a cent.",
  },
  {
    index: "02",
    monogram: "SR",
    avatarTone: "paper",
    name: "Sienna Reid",
    role: "Independent Brand & Web Designer",
    currencies: "GBP + USD",
    workflowTag: "Hybrid invoices · 0% platform fee",
    quote:
      "Instead of juggling three PDFs, I send one clean link combining discovery hours, a fixed website milestone, and a font license expense — wired straight to my own Wise payment button with zero platform fee.",
  },
  {
    index: "03",
    monogram: "AP",
    avatarTone: "charcoal",
    name: "Arjun Patel",
    role: "Fractional Technical Advisor",
    currencies: "INR + USD",
    workflowTag: "Server timers · Idle trim & CSV",
    quote:
      "The timer writes directly to the server, so browser restarts never cost me an afternoon's log. Stepping away gives me a 1-click 15m idle trim, and tax season is one filtered CSV export for my accountant.",
  },
];

const AVATAR_STYLES: Record<PracticeTestimonial["avatarTone"], string> = {
  obsidian: "bg-[#111110] text-[#FAF8F4] border border-[#111110]",
  paper: "bg-[#F5F1E8] text-[#111110] border border-[#DDD6C9]",
  charcoal: "bg-[#1C1B19] text-[#FAF8F4] border border-[#2C2A27]",
};

export function TestimonialsStrip() {
  return (
    <section
      aria-labelledby="practices-heading"
      className="border-t border-[#E7E2D8] bg-[#FBF9F5]"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#7C776E]">
              Built for independent practices
            </p>
            <h2
              id="practices-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl sm:leading-[1.12]"
            >
              Trusted by solo specialists billing{" "}
              <span className="font-editorial italic font-normal text-[#111110]">
                across borders.
              </span>
            </h2>
          </div>

          <p className="font-mono text-xs text-[#7C776E] tabular-nums sm:text-right">
            SOLO PRACTICES · 6 CURRENCIES · 0% CUT
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {PRACTICES.map((item) => (
            <article
              key={item.index}
              className="flex flex-col justify-between rounded-xl border border-[#E7E2D8] bg-[#FFFFFF] p-6 shadow-card-warm transition-colors hover:border-[#DDD6C9]"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] font-medium text-[#7C776E] tabular-nums">
                    {item.index} · {item.workflowTag.toUpperCase()}
                  </span>
                  <span className="inline-flex shrink-0 items-center rounded-full border border-[#E7E2D8] bg-[#FBF9F5] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#4B4843] tabular-nums">
                    {item.currencies}
                  </span>
                </div>

                <blockquote className="mt-5 text-[15px] leading-relaxed text-[#111110]">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <div className="mt-6 border-t border-[#E7E2D8] pt-4">
                <div className="flex items-center gap-3">
                  <div
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold tracking-tight ${AVATAR_STYLES[item.avatarTone]}`}
                  >
                    {item.monogram}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#111110]">
                      {item.name}
                    </div>
                    <div className="truncate text-xs text-[#7C776E]">
                      {item.role}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
