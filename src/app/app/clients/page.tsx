"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useTimer } from "@/components/workspace/TimerContext";
import {
  CURRENCY_META,
  SUPPORTED_CURRENCIES,
  formatCurrency,
  formatDecimalHours,
  type CurrencyCode,
} from "@/lib/money";
import { Button, Input, Label, Modal, Select, Textarea } from "@/components/ui/primitives";

interface ClientRow {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  currency: string;
  archived: boolean;
  projectCount: number;
  activeProjectCount: number;
  invoiceCount: number;
  totalLoggedSeconds: number;
  uninvoicedSeconds: number;
  uninvoicedCents: number;
  billedTotalCents: number;
}

export default function ClientsPage() {
  const { dataVersion } = useTimer();
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClientRow | null>(null);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadClients = useCallback(async () => {
    try {
      const res = await fetch("/api/clients", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setClients(data.clients ?? []);
      }
    } catch {
      setPageError("Failed to load clients");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClients();
  }, [loadClients, dataVersion]);

  function openNewModal() {
    setEditing(null);
    setName("");
    setCompany("");
    setEmail("");
    setAddress("");
    setNotes("");
    setCurrency("USD");
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(client: ClientRow) {
    setEditing(client);
    setName(client.name);
    setCompany(client.company ?? "");
    setEmail(client.email ?? "");
    setAddress(client.address ?? "");
    setNotes(client.notes ?? "");
    setCurrency((client.currency as CurrencyCode) || "USD");
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const endpoint = editing ? `/api/clients/${editing.id}` : "/api/clients";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, company, email, address, notes, currency }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Unable to save client");
        setSaving(false);
        return;
      }
      setModalOpen(false);
      await loadClients();
    } catch {
      setFormError("Network error while saving client");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleArchive(client: ClientRow) {
    setPageError(null);
    const res = await fetch(`/api/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: !client.archived }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPageError(data.error || "Unable to update client");
      return;
    }
    await loadClients();
  }

  async function handleDelete(client: ClientRow) {
    if (!window.confirm(`Delete client "${client.company || client.name}"?`)) return;
    setPageError(null);
    const res = await fetch(`/api/clients/${client.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPageError(data.error || "Unable to delete client");
      return;
    }
    await loadClients();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#18181B]">
          Clients
        </h1>
        <Button onClick={openNewModal}>New client</Button>
      </div>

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

      <div className="overflow-hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF]">
        {loading ? (
          <div className="p-6 text-sm text-[#71717A]">Loading clients...</div>
        ) : clients.length === 0 ? (
          <div className="p-8 text-sm text-[#52525B]">
            No clients yet.{" "}
            <button
              type="button"
              onClick={openNewModal}
              className="font-medium text-[#18181B] underline cursor-pointer"
            >
              Add a client
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]">
                  <th className="px-5 py-3 font-medium">Client</th>
                  <th className="px-3 py-3 font-medium">Billing email</th>
                  <th className="px-3 py-3 font-medium text-right">Projects</th>
                  <th className="px-3 py-3 font-medium text-right">Logged</th>
                  <th className="px-3 py-3 font-medium text-right">Uninvoiced</th>
                  <th className="px-3 py-3 font-medium text-right">Invoiced</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {clients.map((client) => (
                  <tr
                    key={client.id}
                    className={`hover:bg-[#FAFAFA] ${client.archived ? "opacity-60" : ""}`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium text-[#18181B]">
                          {client.company || client.name}
                        </span>
                        <span className="font-mono text-xs text-[#71717A]">{client.currency}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#52525B]">
                        {client.company ? client.name : ""}
                        {client.archived ? " · Archived" : ""}
                      </div>
                    </td>
                    <td className="px-3 py-4 text-[#3F3F46]">{client.email || "—"}</td>
                    <td className="px-3 py-4 text-right font-mono text-[#3F3F46] tabular-nums">
                      {client.activeProjectCount}/{client.projectCount}
                    </td>
                    <td className="px-3 py-4 text-right font-mono text-[#3F3F46] tabular-nums">
                      {formatDecimalHours(client.totalLoggedSeconds)}h
                    </td>
                    <td className="px-3 py-4 text-right font-mono font-semibold text-[#18181B] tabular-nums">
                      {formatCurrency(client.uninvoicedCents, client.currency)}
                    </td>
                    <td className="px-3 py-4 text-right font-mono text-[#3F3F46] tabular-nums">
                      {formatCurrency(client.billedTotalCents, client.currency)}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {client.uninvoicedCents > 0 && (
                          <Link
                            href={`/app/invoices?clientId=${client.id}`}
                            className="inline-flex h-9 items-center rounded-md border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-xs font-medium text-[#18181B] hover:border-[#18181B] hover:bg-[#FAFAFA]"
                          >
                            Invoice
                          </Link>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => openEditModal(client)}>
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleToggleArchive(client)}
                        >
                          {client.archived ? "Restore" : "Archive"}
                        </Button>
                        {client.invoiceCount === 0 && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void handleDelete(client)}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit client" : "New client"}
        description="Client contact and address details appear on generated invoices."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#18181B]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="client-company">Company</Label>
              <Input
                id="client-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Northstar Logistics"
              />
            </div>
            <div>
              <Label htmlFor="client-name">Contact name</Label>
              <Input
                id="client-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Hannah Mercer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Label htmlFor="client-email">Billing email</Label>
              <Input
                id="client-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ap@northstarlogistics.com"
              />
            </div>
            <div>
              <Label htmlFor="client-currency">Currency</Label>
              <Select
                id="client-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              >
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {CURRENCY_META[code].label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="client-address">Billing address</Label>
            <Textarea
              id="client-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={"1200 Western Ave, Floor 8\nSeattle, WA 98101"}
            />
          </div>

          <div>
            <Label htmlFor="client-notes">Default invoice notes</Label>
            <Textarea
              id="client-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Net 15. Reference PO number."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save changes" : "Create client"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
