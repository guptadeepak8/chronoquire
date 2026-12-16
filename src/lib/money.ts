/**
 * Integer/cents-based currency and time calculations.
 * Avoids floating-point rounding drift across billing and invoicing.
 */

export const SUPPORTED_CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; label: string }> = {
  USD: { symbol: "$", label: "USD ($)" },
  EUR: { symbol: "€", label: "EUR (€)" },
  GBP: { symbol: "£", label: "GBP (£)" },
  INR: { symbol: "₹", label: "INR (₹)" },
  CAD: { symbol: "CA$", label: "CAD (CA$)" },
  AUD: { symbol: "A$", label: "AUD (A$)" },
};

export function getCurrencySymbol(currency?: string | null): string {
  const code = (currency || "USD").toUpperCase() as CurrencyCode;
  return CURRENCY_META[code]?.symbol ?? "$";
}

export function dollarsToCents(input: number | string): number {
  const raw = typeof input === "number" ? input.toFixed(2) : input.trim();
  const normalized = raw.replace(/[$€£₹,\s]/g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error("Invalid currency amount");
  }
  const negative = normalized.startsWith("-");
  const clean = negative ? normalized.slice(1) : normalized;
  const [wholePart, fracPart = ""] = clean.split(".");
  const paddedFrac = (fracPart + "00").slice(0, 2);
  const cents = parseInt(wholePart, 10) * 100 + parseInt(paddedFrac, 10);
  return negative ? -cents : cents;
}

export function centsToDollarsInput(cents: number): string {
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  const prefix = cents < 0 ? "-" : "";
  return rem === 0 ? `${prefix}${whole}` : `${prefix}${whole}.${String(rem).padStart(2, "0")}`;
}

/**
 * Computes billable earnings in integer cents using BigInt half-up rounding:
 * earnedCents = round((durationSeconds * hourlyRateCents) / 3600)
 */
export function calculateEarnedCents(
  durationSeconds: number,
  hourlyRateCents: number
): number {
  const secs = Math.max(0, Math.floor(durationSeconds));
  const rate = Math.max(0, Math.floor(hourlyRateCents));
  if (secs === 0 || rate === 0) return 0;
  const numerator = BigInt(secs) * BigInt(rate);
  return Number((numerator + BigInt(1800)) / BigInt(3600));
}

/**
 * Computes integer-cents tax from subtotalCents and basis points (100 bps = 1%).
 */
export function calculateTaxCents(
  subtotalCents: number,
  taxRateBps: number
): number {
  const sub = Math.max(0, Math.floor(subtotalCents));
  const bps = Math.max(0, Math.floor(taxRateBps));
  if (sub === 0 || bps === 0) return 0;
  const numerator = BigInt(sub) * BigInt(bps);
  return Number((numerator + BigInt(5000)) / BigInt(10000));
}

export function percentToBps(percent: number | string): number {
  const raw = typeof percent === "number" ? percent.toFixed(2) : percent.trim();
  if (raw === "") return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new Error("Invalid tax percentage");
  }
  const [whole, frac = ""] = raw.split(".");
  const paddedFrac = (frac + "00").slice(0, 2);
  const bps = parseInt(whole, 10) * 100 + parseInt(paddedFrac, 10);
  if (bps < 0 || bps > 10000) {
    throw new Error("Tax percentage must be between 0 and 100");
  }
  return bps;
}

export function formatBpsPercent(bps: number): string {
  const whole = Math.floor(bps / 100);
  const rem = bps % 100;
  if (rem === 0) return `${whole}%`;
  const trimmed = String(rem).padStart(2, "0").replace(/0+$/, "");
  return `${whole}.${trimmed}%`;
}

export function formatCurrency(
  cents: number,
  currencyOrShowZero: string | boolean = "USD",
  showZeroCentsArg = true
): string {
  const currency = typeof currencyOrShowZero === "string" ? currencyOrShowZero : "USD";
  const showZeroCents =
    typeof currencyOrShowZero === "boolean" ? currencyOrShowZero : showZeroCentsArg;
  const symbol = getCurrencySymbol(currency);
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  const formattedWhole = whole.toLocaleString("en-US");
  const sign = negative ? "-" : "";
  if (!showZeroCents && rem === 0) {
    return `${sign}${symbol}${formattedWhole}`;
  }
  return `${sign}${symbol}${formattedWhole}.${String(rem).padStart(2, "0")}`;
}

export function formatCurrencyTotals(
  byCurrency: Record<string, number>,
  fallbackCurrency = "USD"
): string {
  const entries = Object.entries(byCurrency).filter(([, cents]) => cents !== 0);
  if (entries.length === 0) {
    return formatCurrency(0, fallbackCurrency);
  }
  return entries
    .sort((a, b) => b[1] - a[1])
    .map(([code, cents]) => formatCurrency(cents, code))
    .join(" + ");
}

export function formatRate(hourlyRateCents: number, currency = "USD"): string {
  return `${formatCurrency(hourlyRateCents, currency, false)}/hr`;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function formatDurationCompact(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (hours === 0) {
    return `${minutes}m`;
  }
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

export function formatDecimalHours(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  return (safe / 3600).toFixed(2);
}

export function getEffectiveDurationSeconds(entry: {
  startTime: Date | string;
  endTime: Date | string | null;
  durationSeconds: number | null;
}): number {
  if (entry.durationSeconds != null) {
    return Math.max(0, entry.durationSeconds);
  }
  const startMs = new Date(entry.startTime).getTime();
  const endMs = entry.endTime ? new Date(entry.endTime).getTime() : Date.now();
  return Math.max(0, Math.floor((endMs - startMs) / 1000));
}
