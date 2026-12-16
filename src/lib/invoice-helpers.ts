export function getDaysOverdue(dueDate: Date | string): number {
  const due = new Date(dueDate);
  const now = new Date();
  const dueDay = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diffDays = Math.floor((today - dueDay) / (24 * 60 * 60 * 1000));
  return Math.max(0, diffDays);
}

export function isInvoiceOverdue(
  status: "DRAFT" | "SENT" | "PAID",
  dueDate: Date | string
): boolean {
  if (status !== "SENT") return false;
  return getDaysOverdue(dueDate) > 0;
}

export function buildInvoiceEmailText(params: {
  invoiceNumber: string;
  clientContactName: string;
  issuerName: string;
  totalFormatted: string;
  dueDate: Date | string;
  publicUrl: string | null;
  paymentUrl?: string | null;
  overdueDays?: number;
}): string {
  const dueFormatted = new Date(params.dueDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const isOverdue = (params.overdueDays ?? 0) > 0;
  const subject = isOverdue
    ? `Reminder: Invoice ${params.invoiceNumber} (${params.totalFormatted}) — ${params.overdueDays}d overdue`
    : `Invoice ${params.invoiceNumber} — ${params.totalFormatted} (Due ${dueFormatted})`;

  const lines = [
    `Subject: ${subject}`,
    "",
    `Hi ${params.clientContactName},`,
    "",
    isOverdue
      ? `Following up on invoice ${params.invoiceNumber} for ${params.totalFormatted}, which was due on ${dueFormatted} (${params.overdueDays} days ago).`
      : `Please find invoice ${params.invoiceNumber} for ${params.totalFormatted}, due on ${dueFormatted}.`,
  ];

  if (params.publicUrl) {
    lines.push("", `View invoice & itemized timesheet: ${params.publicUrl}`);
  }
  if (params.paymentUrl) {
    lines.push(`Pay online: ${params.paymentUrl}`);
  }

  lines.push("", "Let me know if you have any questions.", "", `Best,\n${params.issuerName}`);

  return lines.join("\n");
}
