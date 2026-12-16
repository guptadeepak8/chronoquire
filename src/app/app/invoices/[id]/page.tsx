"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTimer } from "@/components/workspace/TimerContext";
import { formatCurrency } from "@/lib/money";
import { buildInvoiceEmailText, getDaysOverdue, isInvoiceOverdue } from "@/lib/invoice-helpers";
import { Button, InvoiceStatusIndicator } from "@/components/ui/primitives";
import {
  InvoiceDocument,
  type InvoiceDocumentData,
  type InvoiceIssuerData,
} from "@/components/invoices/InvoiceDocument";

interface InvoiceDetail extends InvoiceDocumentData {
  id: string;
  publicToken: string | null;
}

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { notifyDataChanged } = useTimer();

  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [issuer, setIssuer] = useState<InvoiceIssuerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mutating, setMutating] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<"link" | "email" | null>(null);

  const loadInvoice = useCallback(async () => {
    try {
      const res = await fetch(`/api/invoices/${params.id}`, { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Invoice not found");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setInvoice(data.invoice);
      setIssuer(data.issuer);
      setError(null);
    } catch {
      setError("Failed to load invoice");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadInvoice();
  }, [loadInvoice]);

  async function updateStatus(nextStatus: "DRAFT" | "SENT" | "PAID") {
    if (!invoice) return;
    setMutating(true);
    setError(null);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Unable to update status");
      } else {
        notifyDataChanged();
        await loadInvoice();
      }
    } catch {
      setError("Network error while updating invoice");
    } finally {
      setMutating(false);
    }
  }

  async function handleDelete() {
    if (!invoice) return;
    if (
      !window.confirm(
        `Delete ${invoice.invoiceNumber}? Linked time entries will return to uninvoiced status.`
      )
    ) {
      return;
    }
    setMutating(true);
    const res = await fetch(`/api/invoices/${invoice.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Unable to delete invoice");
      setMutating(false);
      return;
    }
    notifyDataChanged();
    router.push("/app/invoices");
  }

  async function handleCopyLink() {
    if (!invoice?.publicToken) return;
    const url = `${window.location.origin}/i/${invoice.publicToken}`;
    await navigator.clipboard.writeText(url);
    setCopyFeedback("link");
    setTimeout(() => setCopyFeedback((c) => (c === "link" ? null : c)), 1800);
  }

  async function handleCopyEmail() {
    if (!invoice || !issuer) return;
    const publicUrl = invoice.publicToken
      ? `${window.location.origin}/i/${invoice.publicToken}`
      : null;
    const issuerName =
      issuer.invoiceIssuerMode === "PERSONAL"
        ? issuer.name
        : issuer.businessName || issuer.name;
    const text = buildInvoiceEmailText({
      invoiceNumber: invoice.invoiceNumber,
      clientContactName: invoice.client.name,
      issuerName,
      totalFormatted: formatCurrency(invoice.totalCents, invoice.currency),
      dueDate: invoice.dueDate,
      publicUrl,
      paymentUrl: issuer.paymentUrl,
      overdueDays: invoice.status === "SENT" ? getDaysOverdue(invoice.dueDate) : 0,
    });
    await navigator.clipboard.writeText(text);
    setCopyFeedback("email");
    setTimeout(() => setCopyFeedback((c) => (c === "email" ? null : c)), 1800);
  }

  if (loading) {
    return <div className="p-6 text-sm text-[#71717A]">Loading invoice...</div>;
  }

  if (!invoice || !issuer) {
    return (
      <div className="space-y-4">
        <Link href="/app/invoices" className="text-sm text-[#52525B] hover:text-[#18181B]">
          ← Back to Invoices
        </Link>
        <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6 text-sm text-[#52525B]">
          {error || "Invoice not found"}
        </div>
      </div>
    );
  }

  const overdue = isInvoiceOverdue(invoice.status, invoice.dueDate);

  return (
    <div className="space-y-6">
      {/* Screen-only Action Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link
            href="/app/invoices"
            className="text-sm font-medium text-[#52525B] hover:text-[#18181B]"
          >
            ← Invoices
          </Link>
          <span className="text-[#D4D4D8]">/</span>
          <InvoiceStatusIndicator status={invoice.status} dueDate={invoice.dueDate} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {invoice.publicToken && (
            <>
              <Button size="sm" variant="secondary" onClick={() => void handleCopyLink()}>
                {copyFeedback === "link" ? "Link copied" : "Copy share link"}
              </Button>
              <Link
                href={`/i/${invoice.publicToken}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3.5 text-sm font-medium text-[#18181B] hover:border-[#18181B] hover:bg-[#FAFAFA]"
              >
                Client view
              </Link>
            </>
          )}

          <Button size="sm" variant="secondary" onClick={() => void handleCopyEmail()}>
            {copyFeedback === "email"
              ? "Email copied"
              : overdue
              ? "Copy reminder"
              : "Copy email"}
          </Button>

          {invoice.status === "DRAFT" && (
            <Button
              size="sm"
              variant="secondary"
              disabled={mutating}
              onClick={() => void updateStatus("SENT")}
            >
              Mark as Sent
            </Button>
          )}
          {invoice.status !== "PAID" && (
            <Button
              size="sm"
              variant="secondary"
              disabled={mutating}
              onClick={() => void updateStatus("PAID")}
            >
              Mark as Paid
            </Button>
          )}
          {invoice.status !== "DRAFT" && (
            <Button
              size="sm"
              variant="ghost"
              disabled={mutating}
              onClick={() => void updateStatus("DRAFT")}
            >
              Revert to Draft
            </Button>
          )}
          {invoice.status !== "PAID" && (
            <Button size="sm" variant="ghost" disabled={mutating} onClick={() => void handleDelete()}>
              Delete
            </Button>
          )}
          <Link
            href="/app/settings"
            className="inline-flex h-9 items-center rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3.5 text-sm font-medium text-[#18181B] hover:border-[#18181B] hover:bg-[#FAFAFA]"
          >
            Edit issuer
          </Link>
          <Button size="sm" onClick={() => window.print()}>
            Print / Save PDF
          </Button>
        </div>
      </div>

      {error && (
        <div className="no-print rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-4 py-3 text-sm text-[#18181B]">
          {error}
        </div>
      )}

      {/* Shared Print-Ready Invoice Document */}
      <InvoiceDocument invoice={invoice} issuer={issuer} />
    </div>
  );
}
