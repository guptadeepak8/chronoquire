"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTimer } from "@/components/workspace/TimerContext";
import {
  calculateTaxCents,
  dollarsToCents,
  formatCurrency,
  formatCurrencyTotals,
  formatDecimalHours,
  formatRate,
  percentToBps,
} from "@/lib/money";
import {
  buildInvoiceEmailText,
  getDaysOverdue,
  isInvoiceOverdue,
} from "@/lib/invoice-helpers";
import {
  Button,
  Input,
  InvoiceStatusIndicator,
  Label,
  Modal,
  Select,
  Textarea,
} from "@/components/ui/primitives";

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  publicToken: string | null;
  currency: string;
  status: "DRAFT" | "SENT" | "PAID";
  issueDate: string;
  dueDate: string;
  subtotalCents: number;
  taxRateBps: number;
  taxCents: number;
  totalCents: number;
  notes: string | null;
  entryCount: number;
  customItemCount: number;
  client: {
    id: string;
    name: string;
    company: string | null;
    email: string | null;
    currency: string;
  };
}

interface UninvoicedClientSummary {
  clientId: string;
  clientName: string;
  company: string | null;
  email: string | null;
  currency: string;
  entryCount: number;
  totalSeconds: number;
  totalCents: number;
}

interface ClientBasic {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  currency: string;
  notes: string | null;
}

interface UninvoicedEntryOption {
  id: string;
  projectId: string;
  projectName: string;
  projectCode: string | null;
  description: string;
  startTime: string;
  durationSeconds: number;
  hourlyRateCentsSnapshot: number;
  earnedCents: number;
}

interface CustomItemDraft {
  key: string;
  description: string;
  kind: "FIXED" | "EXPENSE";
  quantity: string;
  unitPrice: string;
}

interface IssuerSummary {
  name: string;
  businessName: string | null;
  invoiceIssuerMode: "PERSONAL" | "COMPANY" | "BOTH";
  paymentUrl: string | null;
}

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function InvoicesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dataVersion, notifyDataChanged } = useTimer();

  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [uninvoicedClients, setUninvoicedClients] = useState<UninvoicedClientSummary[]>([]);
  const [allClients, setAllClients] = useState<ClientBasic[]>([]);
  const [issuer, setIssuer] = useState<IssuerSummary | null>(null);
  const [totals, setTotals] = useState({
    draftByCurrency: {} as Record<string, number>,
    sentByCurrency: {} as Record<string, number>,
    paidByCurrency: {} as Record<string, number>,
    uninvoicedByCurrency: {} as Record<string, number>,
    overdueCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "OVERDUE" | "DRAFT" | "SENT" | "PAID"
  >("ALL");
  const [pageError, setPageError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create invoice modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedClientCurrency, setSelectedClientCurrency] = useState("USD");
  const [clientEntries, setClientEntries] = useState<UninvoicedEntryOption[]>([]);
  const [selectedEntryIds, setSelectedEntryIds] = useState<string[]>([]);
  const [customItems, setCustomItems] = useState<CustomItemDraft[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [issueDate, setIssueDate] = useState(() => formatDateInput(new Date()));
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return formatDateInput(d);
  });
  const [taxPercent, setTaxPercent] = useState("0");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadInvoices = useCallback(async () => {
    try {
      const res = await fetch("/api/invoices", { cache: "no-store" });
      if (!res.ok) {
        setPageError("Failed to load invoices");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setInvoices(data.invoices ?? []);
      setUninvoicedClients(data.uninvoicedClients ?? []);
      setAllClients(data.clients ?? []);
      setIssuer(data.issuer ?? null);
      setTotals(
        data.totals ?? {
          draftByCurrency: {},
          sentByCurrency: {},
          paidByCurrency: {},
          uninvoicedByCurrency: {},
          overdueCount: 0,
        }
      );
      setPageError(null);
    } catch {
      setPageError("Network error while loading invoices");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices, dataVersion]);

  const loadUninvoicedForClient = useCallback(async (cId: string) => {
    if (!cId) {
      setClientEntries([]);
      setSelectedEntryIds([]);
      return;
    }
    setLoadingEntries(true);
    setFormError(null);
    try {
      const res = await fetch(`/api/invoices/uninvoiced?clientId=${encodeURIComponent(cId)}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setClientEntries([]);
        setSelectedEntryIds([]);
        setLoadingEntries(false);
        return;
      }
      const data = await res.json();
      const rows: UninvoicedEntryOption[] = data.entries ?? [];
      setClientEntries(rows);
      setSelectedEntryIds(rows.map((r) => r.id));
      setSelectedClientCurrency(data.client?.currency || "USD");
      setNotes(data.client?.notes ?? "");
    } catch {
      setFormError("Unable to load uninvoiced sessions");
    } finally {
      setLoadingEntries(false);
    }
  }, []);

  const openCreateModal = useCallback(
    (presetClientId?: string) => {
      const targetId =
        presetClientId || uninvoicedClients[0]?.clientId || allClients[0]?.id || "";
      setSelectedClientId(targetId);
      setTaxPercent("0");
      setCustomItems([]);
      setFormError(null);
      setModalOpen(true);
      if (targetId) {
        void loadUninvoicedForClient(targetId);
      } else {
        setClientEntries([]);
        setSelectedEntryIds([]);
      }
    },
    [uninvoicedClients, allClients, loadUninvoicedForClient]
  );

  const queryClientId = searchParams.get("clientId");
  const queryNew = searchParams.get("new");
  const [handledAutoOpen, setHandledAutoOpen] = useState(false);

  useEffect(() => {
    if (loading || handledAutoOpen) return;
    if (queryClientId) {
      setHandledAutoOpen(true);
      openCreateModal(queryClientId);
    } else if (queryNew === "1") {
      setHandledAutoOpen(true);
      openCreateModal();
    }
  }, [loading, handledAutoOpen, queryClientId, queryNew, openCreateModal]);

  function addCustomItem() {
    setCustomItems((prev) => [
      ...prev,
      {
        key: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        description: "",
        kind: "FIXED",
        quantity: "1",
        unitPrice: "",
      },
    ]);
  }

  function updateCustomItem(key: string, patch: Partial<CustomItemDraft>) {
    setCustomItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }

  function removeCustomItem(key: string) {
    setCustomItems((prev) => prev.filter((item) => item.key !== key));
  }

  const previewTotals = useMemo(() => {
    const selectedSet = new Set(selectedEntryIds);
    const chosen = clientEntries.filter((e) => selectedSet.has(e.id));
    const entriesSubtotal = chosen.reduce((sum, e) => sum + e.earnedCents, 0);
    const totalSeconds = chosen.reduce((sum, e) => sum + e.durationSeconds, 0);

    let customSubtotal = 0;
    let customValid = true;
    const parsedCustomItems: {
      description: string;
      kind: "FIXED" | "EXPENSE";
      quantity: number;
      unitAmountCents: number;
    }[] = [];

    for (const item of customItems) {
      if (!item.description.trim() && !item.unitPrice.trim()) continue;
      const qty = parseInt(item.quantity, 10);
      if (!item.description.trim() || Number.isNaN(qty) || qty < 1) {
        customValid = false;
        continue;
      }
      try {
        const unitAmountCents = dollarsToCents(item.unitPrice);
        if (unitAmountCents <= 0) {
          customValid = false;
          continue;
        }
        customSubtotal += qty * unitAmountCents;
        parsedCustomItems.push({
          description: item.description.trim(),
          kind: item.kind,
          quantity: qty,
          unitAmountCents,
        });
      } catch {
        customValid = false;
      }
    }

    const subtotalCents = entriesSubtotal + customSubtotal;
    let taxRateBps = 0;
    let validTax = true;
    try {
      taxRateBps = percentToBps(taxPercent);
    } catch {
      validTax = false;
    }
    const taxCents = validTax ? calculateTaxCents(subtotalCents, taxRateBps) : 0;
    const totalCents = subtotalCents + taxCents;
    return {
      subtotalCents,
      taxRateBps,
      taxCents,
      totalCents,
      totalSeconds,
      validTax,
      customValid,
      parsedCustomItems,
    };
  }, [clientEntries, selectedEntryIds, customItems, taxPercent]);

  function toggleEntry(id: string) {
    setSelectedEntryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleAllEntries() {
    if (selectedEntryIds.length === clientEntries.length) {
      setSelectedEntryIds([]);
    } else {
      setSelectedEntryIds(clientEntries.map((e) => e.id));
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!selectedClientId) {
      setFormError("Select a client");
      return;
    }
    if (!previewTotals.customValid) {
      setFormError("Complete description, quantity, and valid positive price for every custom item");
      return;
    }
    if (selectedEntryIds.length === 0 && previewTotals.parsedCustomItems.length === 0) {
      setFormError("Select at least one tracked session or add a fixed/expense line item");
      return;
    }
    if (!previewTotals.validTax) {
      setFormError("Enter a valid tax percentage between 0 and 100");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: selectedClientId,
          timeEntryIds: selectedEntryIds,
          customItems: previewTotals.parsedCustomItems,
          issueDate: new Date(`${issueDate}T12:00:00.000Z`).toISOString(),
          dueDate: new Date(`${dueDate}T12:00:00.000Z`).toISOString(),
          taxRateBps: previewTotals.taxRateBps,
          notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Unable to create invoice");
        setCreating(false);
        return;
      }
      setModalOpen(false);
      notifyDataChanged();
      router.push(`/app/invoices/${data.invoice.id}`);
    } catch {
      setFormError("Network error while creating invoice");
      setCreating(false);
    }
  }

  async function handleQuickStatus(invoice: InvoiceRow, nextStatus: "SENT" | "PAID") {
    setPageError(null);
    const res = await fetch(`/api/invoices/${invoice.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPageError(data.error || "Unable to update invoice status");
      return;
    }
    notifyDataChanged();
    await loadInvoices();
  }

  async function handleCopyEmail(inv: InvoiceRow) {
    const publicUrl = inv.publicToken
      ? `${window.location.origin}/i/${inv.publicToken}`
      : null;
    const issuerName =
      issuer?.invoiceIssuerMode === "PERSONAL"
        ? issuer.name
        : issuer?.businessName || issuer?.name || "Freelancer";
    const text = buildInvoiceEmailText({
      invoiceNumber: inv.invoiceNumber,
      clientContactName: inv.client.name,
      issuerName,
      totalFormatted: formatCurrency(inv.totalCents, inv.currency),
      dueDate: inv.dueDate,
      publicUrl,
      paymentUrl: issuer?.paymentUrl,
      overdueDays: inv.status === "SENT" ? getDaysOverdue(inv.dueDate) : 0,
    });
    await navigator.clipboard.writeText(text);
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId((curr) => (curr === inv.id ? null : curr)), 1800);
  }

  const filtered = invoices.filter((inv) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "OVERDUE") return isInvoiceOverdue(inv.status, inv.dueDate);
    return inv.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#18181B]">
          Invoices
        </h1>
        <Button onClick={() => openCreateModal()}>New invoice</Button>
      </div>

      {/* Cohesive Segmented Summary Bar */}
      <section className="grid grid-cols-1 divide-y divide-[#E4E4E7] overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0">
          <div className="text-xs font-medium text-[#52525B] uppercase tracking-wider">
            Uninvoiced ready
          </div>
          <div className="mt-1.5 text-xl font-semibold text-[#18181B] tabular-nums">
            {formatCurrencyTotals(totals.uninvoicedByCurrency)}
          </div>
        </div>
        <div className="p-5 sm:border-b lg:border-b-0">
          <div className="text-xs font-medium text-[#52525B] uppercase tracking-wider">Draft</div>
          <div className="mt-1.5 text-xl font-semibold text-[#18181B] tabular-nums">
            {formatCurrencyTotals(totals.draftByCurrency)}
          </div>
        </div>
        <div className="p-5 sm:border-r lg:border-r-0">
          <div className="text-xs font-medium text-[#52525B] uppercase tracking-wider">
            Sent{totals.overdueCount > 0 ? ` · ${totals.overdueCount} overdue` : ""}
          </div>
          <div className="mt-1.5 text-xl font-semibold text-[#18181B] tabular-nums">
            {formatCurrencyTotals(totals.sentByCurrency)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-[#52525B] uppercase tracking-wider">Paid</div>
          <div className="mt-1.5 text-xl font-semibold text-[#18181B] tabular-nums">
            {formatCurrencyTotals(totals.paidByCurrency)}
          </div>
        </div>
      </section>

      {/* Ready to Invoice by Client */}
      {uninvoicedClients.length > 0 && (
        <section className="overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF]">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#FAFAFA] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#18181B]">
              Uninvoiced balances ready to bill
            </h2>
            <span className="text-xs text-[#71717A] tabular-nums">
              {uninvoicedClients.length} clients
            </span>
          </div>
          <div className="divide-y divide-[#E4E4E7]">
            {uninvoicedClients.map((client) => (
              <div
                key={client.clientId}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm hover:bg-[#FAFAFA]"
              >
                <div>
                  <span className="font-medium text-[#18181B]">
                    {client.company || client.clientName}
                  </span>
                  <span className="ml-2.5 text-xs text-[#71717A] tabular-nums">
                    {client.entryCount} sessions · {formatDecimalHours(client.totalSeconds)}h
                  </span>
                </div>
                <div className="flex items-center gap-3.5">
                  <span className="font-mono font-semibold text-[#18181B] tabular-nums">
                    {formatCurrency(client.totalCents, client.currency)}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openCreateModal(client.clientId)}
                  >
                    Create invoice
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {pageError && (
        <div className="flex items-center justify-between rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-4 py-3 text-sm text-[#18181B]">
          <span>{pageError}</span>
          <button
            type="button"
            onClick={() => setPageError(null)}
            className="text-[#52525B] underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E4E4E7]">
        {(["ALL", "OVERDUE", "DRAFT", "SENT", "PAID"] as const).map((tab) => {
          const label =
            tab === "ALL"
              ? "All"
              : tab === "OVERDUE"
              ? "Overdue"
              : tab === "DRAFT"
              ? "Draft"
              : tab === "SENT"
              ? "Sent"
              : "Paid";
          const count =
            tab === "ALL"
              ? invoices.length
              : tab === "OVERDUE"
              ? totals.overdueCount
              : invoices.filter((inv) => inv.status === tab).length;
          const active = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`-mb-px border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[#18181B] text-[#18181B]"
                  : "border-transparent text-[#71717A] hover:text-[#18181B]"
              }`}
            >
              {label}{" "}
              <span className="ml-1 font-mono text-xs text-[#71717A] tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Invoices Table */}
      <div className="overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF]">
        {loading ? (
          <div className="p-6 text-sm text-[#71717A]">Loading invoices...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-sm text-[#52525B]">No invoices in this view.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]">
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-3 py-3 font-medium">Client</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Due</th>
                  <th className="px-3 py-3 font-medium text-right">Items</th>
                  <th className="px-3 py-3 font-medium text-right">Total</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {filtered.map((inv) => {
                  const overdue = isInvoiceOverdue(inv.status, inv.dueDate);
                  return (
                    <tr key={inv.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <Link
                          href={`/app/invoices/${inv.id}`}
                          className="font-mono font-semibold text-[#18181B] underline underline-offset-4"
                        >
                          {inv.invoiceNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-4">
                        <div className="font-medium text-[#18181B]">
                          {inv.client.company || inv.client.name}
                        </div>
                        {inv.client.company && (
                          <div className="text-xs text-[#71717A]">{inv.client.name}</div>
                        )}
                      </td>
                      <td className="px-3 py-4 whitespace-nowrap">
                        <InvoiceStatusIndicator status={inv.status} dueDate={inv.dueDate} />
                      </td>
                      <td className="px-3 py-4 text-[#3F3F46] tabular-nums whitespace-nowrap">
                        {new Date(inv.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-3 py-4 text-right font-mono text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                        {inv.entryCount > 0 ? `${inv.entryCount}h log` : ""}
                        {inv.entryCount > 0 && inv.customItemCount > 0 ? " + " : ""}
                        {inv.customItemCount > 0 ? `${inv.customItemCount} fixed` : ""}
                      </td>
                      <td className="px-3 py-4 text-right font-mono font-semibold text-[#18181B] tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.totalCents, inv.currency)}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="px-2.5"
                            onClick={() => void handleCopyEmail(inv)}
                          >
                            {copiedId === inv.id
                              ? "Copied"
                              : overdue
                              ? "Copy reminder"
                              : "Copy email"}
                          </Button>
                          {inv.status === "DRAFT" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="px-2.5"
                              onClick={() => void handleQuickStatus(inv, "SENT")}
                            >
                              Mark sent
                            </Button>
                          )}
                          {inv.status === "SENT" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="px-2.5"
                              onClick={() => void handleQuickStatus(inv, "PAID")}
                            >
                              Mark paid
                            </Button>
                          )}
                          <Link
                            href={`/app/invoices/${inv.id}`}
                            className="inline-flex h-9 items-center rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-xs font-medium text-[#18181B] hover:border-[#18181B] hover:bg-[#FAFAFA]"
                          >
                            View / PDF
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Invoice Modal — Supports Hourly Sessions + Fixed Milestones / Expenses */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New invoice"
        description="Combine tracked billable sessions with optional fixed milestones or expenses."
        maxWidthClass="max-w-2xl"
      >
        {allClients.length === 0 ? (
          <div className="space-y-4 text-sm text-[#52525B]">
            <p>Create at least one client before generating an invoice.</p>
            <div className="flex justify-end">
              <Link
                href="/app/clients"
                className="inline-flex h-10 items-center rounded-md bg-[#18181B] px-4 text-sm font-medium text-[#FAFAFA]"
              >
                Go to Clients
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateInvoice} className="space-y-5">
            {formError && (
              <div className="rounded-md border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#18181B]">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="inv-client">Client ({selectedClientCurrency})</Label>
                <Select
                  id="inv-client"
                  required
                  value={selectedClientId}
                  onChange={(e) => {
                    setSelectedClientId(e.target.value);
                    void loadUninvoicedForClient(e.target.value);
                  }}
                >
                  {allClients.map((c) => {
                    const uninv = uninvoicedClients.find((u) => u.clientId === c.id);
                    return (
                      <option key={c.id} value={c.id}>
                        {c.company || c.name} ({c.currency}
                        {uninv ? ` · ${formatCurrency(uninv.totalCents, c.currency)} uninvoiced` : ""})
                      </option>
                    );
                  })}
                </Select>
              </div>
              <div>
                <Label htmlFor="inv-tax">Tax rate (%)</Label>
                <Input
                  id="inv-tax"
                  inputMode="decimal"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  placeholder="0"
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="inv-issue">Issue date</Label>
                <Input
                  id="inv-issue"
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="inv-due">Due date</Label>
                <Input
                  id="inv-due"
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            {/* Selectable Uninvoiced Sessions */}
            <div className="overflow-hidden rounded-md border border-[#E4E4E7]">
              <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2.5 text-sm">
                <label className="inline-flex items-center gap-2 font-medium text-[#18181B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      clientEntries.length > 0 &&
                      selectedEntryIds.length === clientEntries.length
                    }
                    disabled={clientEntries.length === 0}
                    onChange={toggleAllEntries}
                    className="h-4 w-4 accent-[#18181B]"
                  />
                  Tracked sessions ({selectedEntryIds.length}/{clientEntries.length})
                </label>
                <span className="font-mono text-xs text-[#52525B] tabular-nums">
                  {formatDecimalHours(previewTotals.totalSeconds)}h
                </span>
              </div>

              {loadingEntries ? (
                <div className="p-4 text-sm text-[#71717A]">Loading uninvoiced sessions...</div>
              ) : clientEntries.length === 0 ? (
                <div className="p-4 text-xs text-[#71717A]">
                  No uninvoiced tracked hours for this client — you can still add fixed-fee or
                  expense items below.
                </div>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-[#E4E4E7]">
                  {clientEntries.map((entry) => {
                    const checked = selectedEntryIds.includes(entry.id);
                    return (
                      <label
                        key={entry.id}
                        className="flex items-start justify-between gap-3 px-4 py-3 text-sm hover:bg-[#FAFAFA] cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleEntry(entry.id)}
                            className="mt-1 h-4 w-4 accent-[#18181B]"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-[#18181B]">
                              {entry.projectName}{" "}
                              <span className="text-xs font-normal text-[#71717A] tabular-nums">
                                ·{" "}
                                {new Date(entry.startTime).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                            <div className="truncate text-xs text-[#52525B]">
                              {entry.description || "Logged work session"}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-mono tabular-nums">
                          <div className="font-semibold text-[#18181B]">
                            {formatCurrency(entry.earnedCents, selectedClientCurrency)}
                          </div>
                          <div className="text-xs text-[#71717A]">
                            {formatDecimalHours(entry.durationSeconds)}h ×{" "}
                            {formatRate(entry.hourlyRateCentsSnapshot, selectedClientCurrency)}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Additional Fixed Milestones & Expenses */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="mb-0">Fixed milestones &amp; expenses (optional)</Label>
                <Button size="sm" variant="secondary" onClick={addCustomItem}>
                  + Add item
                </Button>
              </div>

              {customItems.length > 0 && (
                <div className="space-y-2 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] p-3">
                  {customItems.map((item) => (
                    <div
                      key={item.key}
                      className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
                    >
                      <div className="sm:col-span-2">
                        <Select
                          aria-label="Item type"
                          value={item.kind}
                          onChange={(e) =>
                            updateCustomItem(item.key, {
                              kind: e.target.value as "FIXED" | "EXPENSE",
                            })
                          }
                          className="h-9 px-2 text-xs"
                        >
                          <option value="FIXED">Fixed</option>
                          <option value="EXPENSE">Expense</option>
                        </Select>
                      </div>
                      <div className="sm:col-span-5">
                        <Input
                          aria-label="Item description"
                          value={item.description}
                          onChange={(e) =>
                            updateCustomItem(item.key, { description: e.target.value })
                          }
                          placeholder="Setup fee, hosting, milestone..."
                          className="h-9 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          aria-label="Quantity"
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => updateCustomItem(item.key, { quantity: e.target.value })}
                          className="h-9 text-right font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          aria-label="Unit price"
                          inputMode="decimal"
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateCustomItem(item.key, { unitPrice: e.target.value })
                          }
                          placeholder="0.00"
                          className="h-9 text-right font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => removeCustomItem(item.key)}
                          className="text-xs text-[#52525B] hover:text-[#18181B] underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="inv-notes">Invoice notes</Label>
              <Textarea
                id="inv-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Payment terms, PO reference, or wire instructions"
              />
            </div>

            {/* Totals Preview */}
            <div className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-sm">
              <div className="flex justify-between text-[#52525B] tabular-nums">
                <span>Subtotal</span>
                <span className="font-mono">
                  {formatCurrency(previewTotals.subtotalCents, selectedClientCurrency)}
                </span>
              </div>
              {previewTotals.taxCents > 0 && (
                <div className="mt-1.5 flex justify-between text-[#52525B] tabular-nums">
                  <span>Tax ({taxPercent}%)</span>
                  <span className="font-mono">
                    {formatCurrency(previewTotals.taxCents, selectedClientCurrency)}
                  </span>
                </div>
              )}
              <div className="mt-2.5 flex justify-between border-t border-[#E4E4E7] pt-2.5 text-base font-semibold text-[#18181B] tabular-nums">
                <span>Total ({selectedClientCurrency})</span>
                <span className="font-mono">
                  {formatCurrency(previewTotals.totalCents, selectedClientCurrency)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  creating ||
                  (selectedEntryIds.length === 0 && previewTotals.parsedCustomItems.length === 0)
                }
              >
                {creating ? "Creating..." : "Create draft invoice"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#71717A]">Loading invoices...</div>}>
      <InvoicesContent />
    </Suspense>
  );
}
