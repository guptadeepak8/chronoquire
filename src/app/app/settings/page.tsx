"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Label, Textarea } from "@/components/ui/primitives";

type IssuerMode = "PERSONAL" | "COMPANY" | "BOTH";

interface ProfileData {
  id: string;
  email: string;
  name: string;
  businessName: string | null;
  businessAddress: string | null;
  taxId: string | null;
  paymentUrl: string | null;
  invoiceIssuerMode: IssuerMode;
  currency: string;
}

const ISSUER_OPTIONS: {
  value: IssuerMode;
  title: string;
  description: string;
}[] = [
  {
    value: "PERSONAL",
    title: "Personal name",
    description: "Bill clients under your own legal name.",
  },
  {
    value: "COMPANY",
    title: "Company name",
    description: "Bill under your studio, LLC, or agency name.",
  },
  {
    value: "BOTH",
    title: "Company + Personal",
    description: "Show company title with your name underneath.",
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [paymentUrl, setPaymentUrl] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [issuerMode, setIssuerMode] = useState<IssuerMode>("COMPANY");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.ok) {
          const data: { user: ProfileData } = await res.json();
          setEmail(data.user.email);
          setName(data.user.name);
          setBusinessName(data.user.businessName ?? "");
          setTaxId(data.user.taxId ?? "");
          setPaymentUrl(data.user.paymentUrl ?? "");
          setBusinessAddress(data.user.businessAddress ?? "");
          setIssuerMode(data.user.invoiceIssuerMode ?? "COMPANY");
        }
      } catch {
        setErrorMsg("Unable to load billing profile");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          businessName: businessName.trim() || null,
          taxId: taxId.trim() || null,
          paymentUrl: paymentUrl.trim() || null,
          businessAddress: businessAddress.trim() || null,
          invoiceIssuerMode: issuerMode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to save settings");
      } else {
        setStatusMsg("Billing profile saved.");
        router.refresh();
      }
    } catch {
      setErrorMsg("Network error while saving settings");
    } finally {
      setSaving(false);
    }
  }

  const previewHeadline =
    issuerMode === "PERSONAL"
      ? name.trim() || "Your Name"
      : businessName.trim() || name.trim() || "Your Studio Name";

  const previewSubline =
    issuerMode === "BOTH" && businessName.trim() && name.trim() ? name.trim() : null;

  if (loading) {
    return <div className="p-6 text-sm text-[#71717A]">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#18181B]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#52525B]">
          Control how your personal or company details appear on generated PDF invoices.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6 lg:col-span-7"
        >
          <div>
            <div className="text-xs font-medium text-[#3F3F46] mb-2">
              Invoice issuer identity
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {ISSUER_OPTIONS.map((opt) => {
                const selected = issuerMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setIssuerMode(opt.value)}
                    className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-[#18181B] bg-[#18181B] text-[#FAFAFA]"
                        : "border-[#D4D4D8] bg-[#FFFFFF] text-[#18181B] hover:border-[#18181B]"
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.title}</div>
                    <div
                      className={`mt-1 text-xs leading-snug ${
                        selected ? "text-[#A1A1AA]" : "text-[#52525B]"
                      }`}
                    >
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="settings-name">Full name (personal)</Label>
              <Input
                id="settings-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
              />
            </div>

            <div>
              <Label htmlFor="settings-company">Company / Studio name</Label>
              <Input
                id="settings-company"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Rivera Technical Studio"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="settings-email">Account email</Label>
              <Input id="settings-email" value={email} disabled />
            </div>

            <div>
              <Label htmlFor="settings-taxid">Tax ID / GST / VAT (optional)</Label>
              <Input
                id="settings-taxid"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="EIN 84-1234567"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="settings-payment-url">
              Online payment link (optional — Stripe, PayPal.me, Wise, or UPI)
            </Label>
            <Input
              id="settings-payment-url"
              value={paymentUrl}
              onChange={(e) => setPaymentUrl(e.target.value)}
              placeholder="https://buy.stripe.com/... or https://paypal.me/yourname"
            />
          </div>

          <div>
            <Label htmlFor="settings-address">Billing address &amp; payment instructions</Label>
            <Textarea
              id="settings-address"
              rows={4}
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              placeholder={"418 Market St, Suite 400\nSan Francisco, CA 94105\nbilling@studio.co"}
            />
          </div>

          {errorMsg && (
            <div className="rounded-md border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#18181B]">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#E4E4E7] pt-4">
            <span className="text-sm text-[#3F3F46]">{statusMsg ?? ""}</span>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save billing profile"}
            </Button>
          </div>
        </form>

        {/* Live Invoice Header Preview */}
        <aside className="space-y-3 lg:col-span-5">
          <div className="text-xs font-medium tracking-wider text-[#52525B] uppercase">
            Live invoice header preview
          </div>
          <div className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] p-6">
            <div className="flex flex-col justify-between gap-5 border-b-2 border-[#18181B] pb-5 sm:flex-row">
              <div className="min-w-0">
                <div className="text-base font-semibold tracking-tight text-[#18181B]">
                  {previewHeadline}
                </div>
                {previewSubline && (
                  <div className="mt-0.5 text-sm text-[#52525B]">{previewSubline}</div>
                )}
                {taxId.trim() && (
                  <div className="mt-1 font-mono text-xs text-[#52525B]">
                    Tax ID: {taxId.trim()}
                  </div>
                )}
                {businessAddress.trim() ? (
                  <div className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#3F3F46]">
                    {businessAddress}
                  </div>
                ) : (
                  <div className="mt-1.5 text-xs text-[#52525B]">{email}</div>
                )}
              </div>

              <div className="shrink-0 sm:text-right">
                <div className="text-[11px] font-semibold tracking-widest text-[#71717A] uppercase">
                  Invoice
                </div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                  INV-{new Date().getFullYear()}-004
                </div>
                <div className="mt-2 text-xs text-[#52525B] tabular-nums">
                  Due Net 14
                </div>
              </div>
            </div>

            {paymentUrl.trim() && (
              <div className="mt-4 border-t border-[#E4E4E7] pt-3.5">
                <div className="text-[11px] font-medium tracking-wider text-[#71717A] uppercase">
                  Client pay button on shared invoice
                </div>
                <div className="mt-1.5 inline-flex h-8 items-center rounded-md bg-[#18181B] px-3.5 text-xs font-medium text-[#FAFAFA]">
                  Pay online
                </div>
                <div className="mt-1 truncate font-mono text-[11px] text-[#52525B]">
                  {paymentUrl.trim()}
                </div>
              </div>
            )}

            <div className="mt-4 text-xs text-[#71717A]">
              Updating your issuer identity immediately applies when printing or saving any invoice
              as PDF.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
