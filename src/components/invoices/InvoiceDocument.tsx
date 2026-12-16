import {
  formatBpsPercent,
  formatCurrency,
  formatDecimalHours,
  formatRate,
} from "@/lib/money";
import { getDaysOverdue } from "@/lib/invoice-helpers";

export interface InvoiceDocumentEntry {
  id: string;
  projectName: string;
  description: string;
  startTime: string | Date;
  durationSeconds: number;
  hourlyRateCentsSnapshot: number;
  earnedCents: number;
}

export interface InvoiceDocumentCustomItem {
  id: string;
  description: string;
  kind: "FIXED" | "EXPENSE";
  quantity: number;
  unitAmountCents: number;
  totalCents: number;
}

export interface InvoiceDocumentData {
  invoiceNumber: string;
  currency: string;
  status: "DRAFT" | "SENT" | "PAID";
  issueDate: string | Date;
  dueDate: string | Date;
  subtotalCents: number;
  taxRateBps: number;
  taxCents: number;
  totalCents: number;
  notes: string | null;
  client: {
    name: string;
    company: string | null;
    email: string | null;
    address: string | null;
  };
  timeEntries: InvoiceDocumentEntry[];
  customItems: InvoiceDocumentCustomItem[];
}

export interface InvoiceIssuerData {
  name: string;
  email: string;
  businessName: string | null;
  businessAddress: string | null;
  taxId: string | null;
  paymentUrl: string | null;
  invoiceIssuerMode: "PERSONAL" | "COMPANY" | "BOTH";
}

export function InvoiceDocument({
  invoice,
  issuer,
}: {
  invoice: InvoiceDocumentData;
  issuer: InvoiceIssuerData;
}) {
  const cur = invoice.currency || "USD";
  const totalSeconds = invoice.timeEntries.reduce((sum, e) => sum + e.durationSeconds, 0);
  const overdueDays = invoice.status === "SENT" ? getDaysOverdue(invoice.dueDate) : 0;

  const issuerHeadline =
    issuer.invoiceIssuerMode === "PERSONAL"
      ? issuer.name
      : issuer.businessName || issuer.name;

  const statusText =
    invoice.status === "PAID"
      ? "Paid"
      : invoice.status === "SENT"
      ? overdueDays > 0
        ? `Overdue (${overdueDays}d)`
        : "Sent"
      : "Draft";

  return (
    <article className="print-sheet mx-auto max-w-4xl rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-7 sm:p-12">
      {/* Top Row */}
      <div className="flex flex-col justify-between gap-6 border-b-2 border-[#18181B] pb-7 sm:flex-row">
        <div>
          <div className="text-lg font-semibold tracking-tight text-[#18181B]">
            {issuerHeadline}
          </div>
          {issuer.invoiceIssuerMode === "BOTH" && issuer.businessName && (
            <div className="mt-0.5 text-sm text-[#52525B]">{issuer.name}</div>
          )}
          {issuer.taxId && (
            <div className="mt-1 font-mono text-xs text-[#52525B]">Tax ID: {issuer.taxId}</div>
          )}
          {issuer.businessAddress ? (
            <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3F3F46]">
              {issuer.businessAddress}
            </div>
          ) : (
            <div className="mt-1.5 text-sm text-[#3F3F46]">{issuer.email}</div>
          )}
        </div>

        <div className="sm:text-right">
          <div className="text-xs font-semibold tracking-widest text-[#71717A] uppercase">
            Invoice
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-[#18181B] tabular-nums">
            {invoice.invoiceNumber}
          </div>
          <dl className="mt-3.5 space-y-1.5 text-sm text-[#3F3F46] tabular-nums">
            <div className="flex justify-between gap-6 sm:justify-end">
              <dt className="text-[#71717A]">Issued</dt>
              <dd className="font-medium text-[#18181B]">
                {new Date(invoice.issueDate).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </dd>
            </div>
            <div className="flex justify-between gap-6 sm:justify-end">
              <dt className="text-[#71717A]">Due</dt>
              <dd className="font-medium text-[#18181B]">
                {new Date(invoice.dueDate).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </dd>
            </div>
            <div className="flex justify-between gap-6 sm:justify-end">
              <dt className="text-[#71717A]">Status</dt>
              <dd className="font-medium text-[#18181B]">{statusText}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Bill To & Amount Summary */}
      <div className="grid grid-cols-1 gap-6 border-b border-[#E4E4E7] py-7 sm:grid-cols-2">
        <div>
          <div className="text-xs font-medium tracking-wider text-[#71717A] uppercase">
            Bill to
          </div>
          <div className="mt-2 text-base font-semibold text-[#18181B]">
            {invoice.client.company || invoice.client.name}
          </div>
          {invoice.client.company && (
            <div className="mt-0.5 text-sm text-[#3F3F46]">{invoice.client.name}</div>
          )}
          {invoice.client.email && (
            <div className="mt-0.5 text-sm text-[#3F3F46]">{invoice.client.email}</div>
          )}
          {invoice.client.address && (
            <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3F3F46]">
              {invoice.client.address}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between sm:items-end">
          <div className="text-xs font-medium tracking-wider text-[#71717A] uppercase">
            {invoice.status === "PAID" ? "Amount paid" : "Amount due"}
          </div>
          <div className="mt-1.5 font-mono text-4xl font-semibold tracking-tight text-[#18181B] tabular-nums">
            {formatCurrency(invoice.totalCents, cur)}
          </div>
          <div className="mt-1.5 text-sm text-[#52525B] tabular-nums">
            {invoice.timeEntries.length > 0 && (
              <>
                {invoice.timeEntries.length} sessions · {formatDecimalHours(totalSeconds)}h
              </>
            )}
            {invoice.timeEntries.length > 0 && invoice.customItems.length > 0 && " · "}
            {invoice.customItems.length > 0 && (
              <>
                {invoice.customItems.length}{" "}
                {invoice.customItems.length === 1 ? "line item" : "line items"}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tracked Sessions Table */}
      {invoice.timeEntries.length > 0 && (
        <div className="mt-7 overflow-x-auto">
          <div className="mb-2 text-xs font-medium tracking-wider text-[#71717A] uppercase">
            Tracked hours
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#18181B] text-xs text-[#52525B]">
                <th className="py-3 pr-3 font-medium">#</th>
                <th className="py-3 pr-3 font-medium">Date</th>
                <th className="py-3 pr-3 font-medium">Project &amp; Description</th>
                <th className="py-3 px-3 font-medium text-right">Hours</th>
                <th className="py-3 px-3 font-medium text-right">Rate</th>
                <th className="py-3 pl-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              {invoice.timeEntries.map((entry, idx) => (
                <tr key={entry.id}>
                  <td className="py-3.5 pr-3 font-mono text-xs text-[#71717A] tabular-nums align-top">
                    {String(idx + 1).padStart(2, "0")}
                  </td>
                  <td className="py-3.5 pr-3 text-[#52525B] tabular-nums whitespace-nowrap align-top">
                    {new Date(entry.startTime).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </td>
                  <td className="py-3.5 pr-3 align-top">
                    <div className="font-medium text-[#18181B]">{entry.projectName}</div>
                    {entry.description && (
                      <div className="mt-0.5 text-sm text-[#3F3F46]">{entry.description}</div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-[#18181B] tabular-nums whitespace-nowrap align-top">
                    {formatDecimalHours(entry.durationSeconds)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-[#3F3F46] tabular-nums whitespace-nowrap align-top">
                    {formatRate(entry.hourlyRateCentsSnapshot, cur)}
                  </td>
                  <td className="py-3.5 pl-3 text-right font-mono font-semibold text-[#18181B] tabular-nums whitespace-nowrap align-top">
                    {formatCurrency(entry.earnedCents, cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Fixed-Fee & Expense Line Items */}
      {invoice.customItems.length > 0 && (
        <div className="mt-7 overflow-x-auto">
          <div className="mb-2 text-xs font-medium tracking-wider text-[#71717A] uppercase">
            Fixed milestones &amp; expenses
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#18181B] text-xs text-[#52525B]">
                <th className="py-3 pr-3 font-medium">Type</th>
                <th className="py-3 pr-3 font-medium">Description</th>
                <th className="py-3 px-3 font-medium text-right">Qty</th>
                <th className="py-3 px-3 font-medium text-right">Unit price</th>
                <th className="py-3 pl-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              {invoice.customItems.map((item) => (
                <tr key={item.id}>
                  <td className="py-3.5 pr-3 font-mono text-xs text-[#52525B] uppercase whitespace-nowrap align-top">
                    {item.kind === "EXPENSE" ? "Expense" : "Fixed"}
                  </td>
                  <td className="py-3.5 pr-3 font-medium text-[#18181B] align-top">
                    {item.description}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-[#18181B] tabular-nums whitespace-nowrap align-top">
                    {item.quantity}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-[#3F3F46] tabular-nums whitespace-nowrap align-top">
                    {formatCurrency(item.unitAmountCents, cur)}
                  </td>
                  <td className="py-3.5 pl-3 text-right font-mono font-semibold text-[#18181B] tabular-nums whitespace-nowrap align-top">
                    {formatCurrency(item.totalCents, cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Totals */}
      <div className="mt-7 flex flex-col justify-between gap-6 border-t border-[#E4E4E7] pt-6 sm:flex-row sm:items-end">
        <div>
          {issuer.paymentUrl && invoice.status !== "PAID" && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium tracking-wider text-[#71717A] uppercase">
                Online payment
              </div>
              <a
                href={issuer.paymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="no-print inline-flex h-10 items-center rounded-md bg-[#18181B] px-5 text-sm font-medium text-[#FAFAFA] hover:bg-[#27272A]"
              >
                Pay {formatCurrency(invoice.totalCents, cur)} online
              </a>
              <div className="font-mono text-xs text-[#52525B] break-all">
                {issuer.paymentUrl}
              </div>
            </div>
          )}
        </div>

        <dl className="w-full max-w-xs space-y-2.5 text-sm tabular-nums">
          {totalSeconds > 0 && (
            <div className="flex justify-between text-[#52525B]">
              <dt>Total hours</dt>
              <dd className="font-mono text-[#18181B]">{formatDecimalHours(totalSeconds)}h</dd>
            </div>
          )}
          <div className="flex justify-between text-[#52525B]">
            <dt>Subtotal</dt>
            <dd className="font-mono text-[#18181B]">
              {formatCurrency(invoice.subtotalCents, cur)}
            </dd>
          </div>
          {invoice.taxCents > 0 && (
            <div className="flex justify-between text-[#52525B]">
              <dt>Tax ({formatBpsPercent(invoice.taxRateBps)})</dt>
              <dd className="font-mono text-[#18181B]">{formatCurrency(invoice.taxCents, cur)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t-2 border-[#18181B] pt-3 text-base font-semibold text-[#18181B]">
            <dt>Total ({cur})</dt>
            <dd className="font-mono">{formatCurrency(invoice.totalCents, cur)}</dd>
          </div>
        </dl>
      </div>

      {/* Notes */}
      {invoice.notes && (
        <div className="mt-9 border-t border-[#E4E4E7] pt-6">
          <div className="text-xs font-medium tracking-wider text-[#71717A] uppercase">
            Notes
          </div>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#3F3F46]">
            {invoice.notes}
          </p>
        </div>
      )}
    </article>
  );
}
