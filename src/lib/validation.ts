import { z } from "zod";
import { SUPPORTED_CURRENCIES } from "./money";

export const currencySchema = z.enum(SUPPORTED_CURRENCIES);

const safePaymentUrlSchema = z
  .string()
  .trim()
  .max(400)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return (
          parsed.protocol === "https:" ||
          parsed.protocol === "http:" ||
          parsed.protocol === "upi:"
        );
      } catch {
        return false;
      }
    },
    { message: "Payment link must start with https://, http://, or upi://" }
  );

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Valid email required").toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  businessName: z.string().trim().max(120).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100).optional(),
  businessName: z.string().trim().max(120).nullable().optional(),
  businessAddress: z.string().trim().max(400).nullable().optional(),
  taxId: z.string().trim().max(64).nullable().optional(),
  paymentUrl: safePaymentUrlSchema.nullable().optional(),
  invoiceIssuerMode: z.enum(["PERSONAL", "COMPANY", "BOTH"]).optional(),
});

export const clientCreateSchema = z.object({
  name: z.string().trim().min(1, "Client name is required").max(120),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  address: z.string().trim().max(400).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  currency: currencySchema.optional().default("USD"),
});

export const clientUpdateSchema = clientCreateSchema.partial().extend({
  archived: z.boolean().optional(),
});

export const projectCreateSchema = z.object({
  clientId: z.string().min(1, "Client is required"),
  name: z.string().trim().min(1, "Project name is required").max(120),
  code: z.string().trim().max(24).optional().or(z.literal("")),
  hourlyRateCents: z
    .number()
    .int("Rate must be integer cents")
    .min(0, "Rate cannot be negative")
    .max(100_000_000, "Rate exceeds maximum"),
  budgetHours: z.number().int().min(1).max(100000).nullable().optional(),
  budgetPeriod: z.enum(["TOTAL", "MONTHLY"]).optional().default("TOTAL"),
  status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]).optional(),
});

export const projectUpdateSchema = z.object({
  clientId: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  code: z.string().trim().max(24).nullable().optional(),
  hourlyRateCents: z.number().int().min(0).max(100_000_000).optional(),
  budgetHours: z.number().int().min(1).max(100000).nullable().optional(),
  budgetPeriod: z.enum(["TOTAL", "MONTHLY"]).optional(),
  status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]).optional(),
});

export const timerStartSchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  description: z.string().trim().max(500).optional().default(""),
  billable: z.boolean().optional().default(true),
});

export const timerUpdateSchema = z.object({
  description: z.string().trim().max(500).optional(),
  billable: z.boolean().optional(),
  projectId: z.string().min(1).optional(),
  trimSeconds: z.number().int().min(1).max(86400).optional(),
});

export const timerStopSchema = z.object({
  description: z.string().trim().max(500).optional(),
  trimSeconds: z.number().int().min(0).max(86400).optional(),
});

export const timeEntryCreateSchema = z
  .object({
    projectId: z.string().min(1, "Project is required"),
    description: z.string().trim().max(500).optional().default(""),
    startTime: z.string().datetime({ message: "Valid start time required" }),
    endTime: z.string().datetime({ message: "Valid end time required" }),
    billable: z.boolean().optional().default(true),
  })
  .refine((data) => new Date(data.endTime).getTime() > new Date(data.startTime).getTime(), {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export const timeEntryUpdateSchema = z
  .object({
    projectId: z.string().min(1).optional(),
    description: z.string().trim().max(500).optional(),
    startTime: z.string().datetime().optional(),
    endTime: z.string().datetime().optional(),
    durationSeconds: z.number().int().min(60, "Duration must be at least 1 minute").max(86400 * 7).optional(),
    billable: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return new Date(data.endTime).getTime() > new Date(data.startTime).getTime();
      }
      return true;
    },
    { message: "End time must be after start time", path: ["endTime"] }
  );

export const timeEntryQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  projectId: z.string().optional(),
  clientId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  status: z.enum(["all", "uninvoiced", "invoiced", "nonbillable"]).optional().default("all"),
  limit: z.coerce.number().int().min(1).max(500).optional().default(100),
});

export const invoiceCustomItemSchema = z.object({
  description: z.string().trim().min(1, "Item description is required").max(240),
  kind: z.enum(["FIXED", "EXPENSE"]).default("FIXED"),
  quantity: z.number().int().min(1).max(1000).default(1),
  unitAmountCents: z.number().int().min(1, "Amount must be greater than zero").max(100_000_000),
});

export const invoiceCreateSchema = z
  .object({
    clientId: z.string().min(1, "Client is required"),
    timeEntryIds: z.array(z.string().min(1)).optional().default([]),
    customItems: z.array(invoiceCustomItemSchema).max(50).optional().default([]),
    issueDate: z.string().datetime(),
    dueDate: z.string().datetime(),
    taxRateBps: z.number().int().min(0).max(10000).optional().default(0),
    notes: z.string().trim().max(1000).optional().default(""),
  })
  .refine((data) => data.timeEntryIds.length > 0 || data.customItems.length > 0, {
    message: "Select at least one time entry or add a custom line item",
    path: ["timeEntryIds"],
  });

export const invoiceUpdateSchema = z.object({
  status: z.enum(["DRAFT", "SENT", "PAID"]).optional(),
  dueDate: z.string().datetime().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  regeneratePublicToken: z.boolean().optional(),
});

export function formatZodError(error: z.ZodError): string {
  return error.issues.map((i) => i.message).join("; ");
}
