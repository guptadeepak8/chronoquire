import crypto from "crypto";
import { PrismaClient, ProjectStatus, InvoiceStatus, BudgetPeriod, InvoiceItemKind } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { calculateEarnedCents, calculateTaxCents } from "../src/lib/money";

const prisma = new PrismaClient();

function daysAgoAt(daysAgo: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  const demoEmail = "demo@chronoquire.app";

  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (existing) {
    console.log("Demo account already exists, resetting demo workspace data...");
    await prisma.user.delete({ where: { id: existing.id } });
  }

  const user = await prisma.user.create({
    data: {
      email: demoEmail,
      name: "Alex Rivera",
      passwordHash: hashPassword("demo1234"),
      businessName: "Rivera Technical Studio",
      businessAddress: "418 Market St, Suite 400\nSan Francisco, CA 94105\nbilling@riverastudio.co",
      taxId: "EIN 84-2910442",
      paymentUrl: "https://buy.stripe.com/test_demo_rivera",
      currency: "USD",
    },
  });

  const [northstar, kestrel, bramwell, alder] = await Promise.all([
    prisma.client.create({
      data: {
        userId: user.id,
        name: "Hannah Mercer",
        company: "Northstar Logistics",
        email: "ap@northstarlogistics.com",
        address: "1200 Western Ave, Floor 8\nSeattle, WA 98101",
        notes: "Net 15 payment terms. Reference PO-4419 on invoices.",
      },
    }),
    prisma.client.create({
      data: {
        userId: user.id,
        name: "David Okafor",
        company: "Kestrel Health",
        email: "finance@kestrelhealth.io",
        address: "85 Broad St, Suite 1400\nNew York, NY 10004",
        notes: "Monthly billing cycle on the 1st and 15th.",
      },
    }),
    prisma.client.create({
      data: {
        userId: user.id,
        name: "Claire Lindqvist",
        company: "Bramwell Architecture",
        email: "claire@bramwellarch.com",
        address: "240 NW 11th Ave\nPortland, OR 97209",
        notes: "Send PDF invoice directly to Claire. Billed in EUR.",
        currency: "EUR",
      },
    }),
    prisma.client.create({
      data: {
        userId: user.id,
        name: "Kenji Takahashi",
        company: "Alder Labs",
        email: "ops@alderlabs.dev",
        address: "600 Congress Ave\nAustin, TX 78701",
        notes: "Retainer advisory plus sprint engineering.",
      },
    }),
  ]);

  const [pDispatch, pAudit, pPortal, pBrand, pTelemetry, pAdvisory] = await Promise.all([
    prisma.project.create({
      data: {
        userId: user.id,
        clientId: northstar.id,
        name: "Dispatch Routing Console",
        code: "NS-ROUTE",
        hourlyRateCents: 14500, // $145/hr
        budgetHours: 60,
        status: ProjectStatus.ACTIVE,
      },
    }),
    prisma.project.create({
      data: {
        userId: user.id,
        clientId: northstar.id,
        name: "API Rate-Limit Audit",
        code: "NS-API",
        hourlyRateCents: 16000, // $160/hr
        budgetHours: 20,
        status: ProjectStatus.ACTIVE,
      },
    }),
    prisma.project.create({
      data: {
        userId: user.id,
        clientId: kestrel.id,
        name: "Patient Intake Portal",
        code: "KH-PORTAL",
        hourlyRateCents: 12500, // $125/hr (raised from $110/hr historically!)
        budgetHours: 25,
        budgetPeriod: BudgetPeriod.MONTHLY,
        status: ProjectStatus.ACTIVE,
      },
    }),
    prisma.project.create({
      data: {
        userId: user.id,
        clientId: bramwell.id,
        name: "Portfolio CMS Rebuild",
        code: "BA-CMS",
        hourlyRateCents: 9500, // $95/hr
        budgetHours: 40,
        status: ProjectStatus.ACTIVE,
      },
    }),
    prisma.project.create({
      data: {
        userId: user.id,
        clientId: alder.id,
        name: "Telemetry Ingestion Pipeline",
        code: "AL-PIPE",
        hourlyRateCents: 15000, // $150/hr
        budgetHours: 50,
        status: ProjectStatus.ACTIVE,
      },
    }),
    prisma.project.create({
      data: {
        userId: user.id,
        clientId: alder.id,
        name: "Architecture Advisory",
        code: "AL-ADV",
        hourlyRateCents: 17500, // $175/hr
        budgetHours: 12,
        status: ProjectStatus.PAUSED,
      },
    }),
  ]);

  type SeedEntry = {
    projectId: string;
    description: string;
    daysAgo: number;
    startHour: number;
    startMin?: number;
    durationMinutes: number;
    rateCents: number;
    billable?: boolean;
    bucket: "paid_northstar" | "sent_kestrel" | "draft_bramwell" | "uninvoiced";
  };

  const entriesData: SeedEntry[] = [
    // Paid invoice — Northstar (18–14 days ago)
    {
      projectId: pDispatch.id,
      description: "Schema normalization for multi-stop shipment waypoints",
      daysAgo: 18,
      startHour: 9,
      durationMinutes: 195,
      rateCents: 14500,
      bucket: "paid_northstar",
    },
    {
      projectId: pDispatch.id,
      description: "Live manifest filtering and keyboard triage shortcuts",
      daysAgo: 17,
      startHour: 10,
      durationMinutes: 210,
      rateCents: 14500,
      bucket: "paid_northstar",
    },
    {
      projectId: pAudit.id,
      description: "Token bucket throttling benchmark on webhook ingestion",
      daysAgo: 16,
      startHour: 13,
      durationMinutes: 150,
      rateCents: 16000,
      bucket: "paid_northstar",
    },
    {
      projectId: pDispatch.id,
      description: "Dispatch table virtualization and CSV manifest export",
      daysAgo: 15,
      startHour: 9,
      startMin: 30,
      durationMinutes: 180,
      rateCents: 14500,
      bucket: "paid_northstar",
    },

    // Sent invoice — Kestrel Health (historical rate snapshot $110/hr before increase to $125/hr!)
    {
      projectId: pPortal.id,
      description: "Multi-step intake validation and server actions",
      daysAgo: 14,
      startHour: 9,
      durationMinutes: 225,
      rateCents: 11000, // Old rate snapshot preserved!
      bucket: "sent_kestrel",
    },
    {
      projectId: pPortal.id,
      description: "Insurance document upload pipeline and MIME verification",
      daysAgo: 13,
      startHour: 11,
      durationMinutes: 180,
      rateCents: 11000, // Old rate snapshot preserved!
      bucket: "sent_kestrel",
    },
    {
      projectId: pPortal.id,
      description: "Accessibility keyboard pass and error summary state",
      daysAgo: 12,
      startHour: 14,
      durationMinutes: 165,
      rateCents: 11000, // Old rate snapshot preserved!
      bucket: "sent_kestrel",
    },

    // Draft invoice — Bramwell Architecture (11–8 days ago)
    {
      projectId: pBrand.id,
      description: "Editorial grid layout and responsive image sizing",
      daysAgo: 11,
      startHour: 10,
      durationMinutes: 195,
      rateCents: 9500,
      bucket: "draft_bramwell",
    },
    {
      projectId: pBrand.id,
      description: "Project archive filtering by year and typology",
      daysAgo: 9,
      startHour: 13,
      durationMinutes: 165,
      rateCents: 9500,
      bucket: "draft_bramwell",
    },
    {
      projectId: pBrand.id,
      description: "Static generation cache invalidation webhook",
      daysAgo: 8,
      startHour: 9,
      durationMinutes: 120,
      rateCents: 9500,
      bucket: "draft_bramwell",
    },

    // Uninvoiced recent work across clients (last 10 days)
    {
      projectId: pTelemetry.id,
      description: "Batch writer backpressure queue and dead-letter handling",
      daysAgo: 10,
      startHour: 9,
      durationMinutes: 210,
      rateCents: 15000,
      bucket: "uninvoiced",
    },
    {
      projectId: pDispatch.id,
      description: "Carrier exception alerts and dispatch SLA calculation",
      daysAgo: 9,
      startHour: 9,
      durationMinutes: 150,
      rateCents: 14500,
      bucket: "uninvoiced",
    },
    {
      projectId: pTelemetry.id,
      description: "Postgres partitioning migration for 90-day event retention",
      daysAgo: 7,
      startHour: 10,
      durationMinutes: 240,
      rateCents: 15000,
      bucket: "uninvoiced",
    },
    {
      projectId: pPortal.id,
      description: "Clinic scheduling conflict detection under new Q4 rate",
      daysAgo: 6,
      startHour: 9,
      durationMinutes: 195,
      rateCents: 12500,
      bucket: "uninvoiced",
    },
    {
      projectId: pAudit.id,
      description: "Redis sliding window prototype and latency report",
      daysAgo: 6,
      startHour: 14,
      durationMinutes: 135,
      rateCents: 16000,
      bucket: "uninvoiced",
    },
    {
      projectId: pDispatch.id,
      description: "Route reassignment modal and optimistic queue updates",
      daysAgo: 5,
      startHour: 9,
      startMin: 15,
      durationMinutes: 210,
      rateCents: 14500,
      bucket: "uninvoiced",
    },
    {
      projectId: pBrand.id,
      description: "Print stylesheet for studio monograph case studies",
      daysAgo: 5,
      startHour: 14,
      durationMinutes: 120,
      rateCents: 9500,
      bucket: "uninvoiced",
    },
    {
      projectId: pTelemetry.id,
      description: "Metrics rollup index tuning and query plan verification",
      daysAgo: 4,
      startHour: 10,
      durationMinutes: 180,
      rateCents: 15000,
      bucket: "uninvoiced",
    },
    {
      projectId: pPortal.id,
      description: "SMS appointment reminder webhook and retry policy",
      daysAgo: 4,
      startHour: 15,
      durationMinutes: 135,
      rateCents: 12500,
      bucket: "uninvoiced",
    },
    {
      projectId: pDispatch.id,
      description: "Driver shift handoff summary and timezone normalization",
      daysAgo: 3,
      startHour: 9,
      durationMinutes: 195,
      rateCents: 14500,
      bucket: "uninvoiced",
    },
    {
      projectId: pAdvisory.id,
      description: "Quarterly database sharding review call and memo",
      daysAgo: 3,
      startHour: 14,
      durationMinutes: 90,
      rateCents: 17500,
      bucket: "uninvoiced",
    },
    {
      projectId: pPortal.id,
      description: "Internal QA sync and staging deployment verification",
      daysAgo: 2,
      startHour: 10,
      durationMinutes: 75,
      rateCents: 12500,
      billable: false,
      bucket: "uninvoiced",
    },
    {
      projectId: pTelemetry.id,
      description: "Schema validation strictness pass with Zod payload guards",
      daysAgo: 2,
      startHour: 13,
      durationMinutes: 180,
      rateCents: 15000,
      bucket: "uninvoiced",
    },
    {
      projectId: pDispatch.id,
      description: "End-to-end integration tests for route pricing snapshots",
      daysAgo: 1,
      startHour: 9,
      durationMinutes: 210,
      rateCents: 14500,
      bucket: "uninvoiced",
    },
    {
      projectId: pPortal.id,
      description: "Intake summary PDF export alignment and clinic header",
      daysAgo: 1,
      startHour: 14,
      durationMinutes: 150,
      rateCents: 12500,
      bucket: "uninvoiced",
    },
    {
      projectId: pBrand.id,
      description: "Typography scale refinement for mobile portfolio drawers",
      daysAgo: 0,
      startHour: 9,
      durationMinutes: 105,
      rateCents: 9500,
      bucket: "uninvoiced",
    },
    {
      projectId: pDispatch.id,
      description: "Final pass on carrier webhook signature verification",
      daysAgo: 0,
      startHour: 11,
      durationMinutes: 95,
      rateCents: 14500,
      bucket: "uninvoiced",
    },
  ];

  const createdEntries: { id: string; bucket: SeedEntry["bucket"]; durationSeconds: number; rateCents: number }[] = [];

  for (const item of entriesData) {
    const startTime = daysAgoAt(item.daysAgo, item.startHour, item.startMin ?? 0);
    const durationSeconds = item.durationMinutes * 60;
    const endTime = new Date(startTime.getTime() + durationSeconds * 1000);

    const created = await prisma.timeEntry.create({
      data: {
        userId: user.id,
        projectId: item.projectId,
        description: item.description,
        startTime,
        endTime,
        durationSeconds,
        hourlyRateCentsSnapshot: item.rateCents,
        billable: item.billable ?? true,
      },
    });
    createdEntries.push({
      id: created.id,
      bucket: item.bucket,
      durationSeconds,
      rateCents: item.rateCents,
    });
  }

  async function createInvoiceFromBucket(params: {
    bucket: SeedEntry["bucket"];
    clientId: string;
    currency: string;
    invoiceNumber: string;
    status: InvoiceStatus;
    issueDaysAgo: number;
    dueDaysOffset: number;
    taxRateBps: number;
    notes: string;
    customItems?: {
      description: string;
      kind: InvoiceItemKind;
      quantity: number;
      unitAmountCents: number;
    }[];
  }) {
    const bucketRows = createdEntries.filter((e) => e.bucket === params.bucket);
    const entriesSubtotal = bucketRows.reduce(
      (sum, row) => sum + calculateEarnedCents(row.durationSeconds, row.rateCents),
      0
    );
    const items = (params.customItems ?? []).map((item) => ({
      ...item,
      totalCents: item.quantity * item.unitAmountCents,
    }));
    const customSubtotal = items.reduce((sum, item) => sum + item.totalCents, 0);
    const subtotalCents = entriesSubtotal + customSubtotal;
    const taxCents = calculateTaxCents(subtotalCents, params.taxRateBps);
    const totalCents = subtotalCents + taxCents;
    const issueDate = daysAgoAt(params.issueDaysAgo, 9, 0);
    const dueDate = new Date(issueDate.getTime() + params.dueDaysOffset * 24 * 60 * 60 * 1000);

    const invoice = await prisma.invoice.create({
      data: {
        userId: user.id,
        clientId: params.clientId,
        invoiceNumber: params.invoiceNumber,
        publicToken: crypto.randomBytes(16).toString("hex"),
        currency: params.currency,
        status: params.status,
        issueDate,
        dueDate,
        subtotalCents,
        taxRateBps: params.taxRateBps,
        taxCents,
        totalCents,
        notes: params.notes,
        sentAt: params.status !== InvoiceStatus.DRAFT ? issueDate : null,
        paidAt: params.status === InvoiceStatus.PAID ? daysAgoAt(Math.max(1, params.issueDaysAgo - 5), 14, 0) : null,
        ...(items.length > 0 ? { customItems: { create: items } } : {}),
      },
    });

    await prisma.timeEntry.updateMany({
      where: { id: { in: bucketRows.map((b) => b.id) } },
      data: { invoiceId: invoice.id },
    });
  }

  const year = new Date().getFullYear();

  await createInvoiceFromBucket({
    bucket: "paid_northstar",
    clientId: northstar.id,
    currency: "USD",
    invoiceNumber: `INV-${year}-001`,
    status: InvoiceStatus.PAID,
    issueDaysAgo: 14,
    dueDaysOffset: 15,
    taxRateBps: 0,
    notes: "PO-4419. Wire transfer received.",
  });

  await createInvoiceFromBucket({
    bucket: "sent_kestrel",
    clientId: kestrel.id,
    currency: "USD",
    invoiceNumber: `INV-${year}-002`,
    status: InvoiceStatus.SENT,
    issueDaysAgo: 18,
    dueDaysOffset: 14, // 4 days overdue to demonstrate overdue tracking & reminder copy
    taxRateBps: 0,
    notes: "Billed at legacy $110/hr Q3 rate snapshot prior to Q4 rate revision. ACH preferred.",
  });

  await createInvoiceFromBucket({
    bucket: "draft_bramwell",
    clientId: bramwell.id,
    currency: "EUR",
    invoiceNumber: `INV-${year}-003`,
    status: InvoiceStatus.DRAFT,
    issueDaysAgo: 3,
    dueDaysOffset: 14,
    taxRateBps: 0,
    notes: "Phase 1 CMS rebuild milestone + hosting setup. Net 14.",
    customItems: [
      {
        description: "CMS architecture setup milestone (fixed)",
        kind: InvoiceItemKind.FIXED,
        quantity: 1,
        unitAmountCents: 35000,
      },
      {
        description: "Staging CDN & domain configuration expense",
        kind: InvoiceItemKind.EXPENSE,
        quantity: 1,
        unitAmountCents: 2900,
      },
    ],
  });

  console.log("Seeded demo account: demo@chronoquire.app / demo1234");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
