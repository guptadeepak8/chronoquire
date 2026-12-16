import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { calculateEarnedCents, getEffectiveDurationSeconds } from "@/lib/money";
import { InvoiceDocument } from "@/components/invoices/InvoiceDocument";
import { PublicInvoiceActions } from "@/components/invoices/PublicInvoiceActions";
import { InvoiceStatusIndicator } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function PublicInvoicePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!token || token.length < 12) {
    notFound();
  }

  const invoice = await prisma.invoice.findUnique({
    where: { publicToken: token },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          businessName: true,
          businessAddress: true,
          taxId: true,
          paymentUrl: true,
          invoiceIssuerMode: true,
        },
      },
      client: {
        select: {
          name: true,
          company: true,
          email: true,
          address: true,
        },
      },
      timeEntries: {
        orderBy: { startTime: "asc" },
        include: {
          project: { select: { name: true } },
        },
      },
      customItems: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!invoice) {
    notFound();
  }

  const docData = {
    invoiceNumber: invoice.invoiceNumber,
    currency: invoice.currency,
    status: invoice.status,
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    subtotalCents: invoice.subtotalCents,
    taxRateBps: invoice.taxRateBps,
    taxCents: invoice.taxCents,
    totalCents: invoice.totalCents,
    notes: invoice.notes,
    client: invoice.client,
    timeEntries: invoice.timeEntries.map((entry) => {
      const durationSeconds = getEffectiveDurationSeconds(entry);
      return {
        id: entry.id,
        projectName: entry.project.name,
        description: entry.description,
        startTime: entry.startTime,
        durationSeconds,
        hourlyRateCentsSnapshot: entry.hourlyRateCentsSnapshot,
        earnedCents: calculateEarnedCents(durationSeconds, entry.hourlyRateCentsSnapshot),
      };
    }),
    customItems: invoice.customItems.map((item) => ({
      id: item.id,
      description: item.description,
      kind: item.kind,
      quantity: item.quantity,
      unitAmountCents: item.unitAmountCents,
      totalCents: item.totalCents,
    })),
  };

  return (
    <div className="min-h-screen bg-[#F4F4F5] text-[#18181B]">
      {/* Screen-only client header */}
      <header className="no-print border-b border-[#E4E4E7] bg-[#FFFFFF]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <span className="font-mono text-sm font-semibold text-[#18181B]">
              {invoice.invoiceNumber}
            </span>
            <span className="text-[#D4D4D8]">/</span>
            <InvoiceStatusIndicator status={invoice.status} dueDate={invoice.dueDate} />
          </div>
          <PublicInvoiceActions
            paymentUrl={invoice.user.paymentUrl}
            isPaid={invoice.status === "PAID"}
          />
        </div>
      </header>

      <main className="print-container px-4 py-8 sm:px-6 sm:py-10">
        <InvoiceDocument invoice={docData} issuer={invoice.user} />
      </main>

      <footer className="no-print pb-10 text-center text-xs text-[#71717A]">
        Invoiced with{" "}
        <Link href="/" className="font-medium text-[#18181B] underline underline-offset-4">
          Chronoquire
        </Link>
      </footer>
    </div>
  );
}
