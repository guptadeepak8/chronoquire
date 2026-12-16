# Chronoquire — Freelance Time Tracking & Invoicing SaaS

Full-stack SaaS web application and marketing landing page for freelancers to track billable working hours across multiple client projects, manage independent hourly rates with historical rate snapshots, review time analytics, and generate print-ready PDF invoices.

## Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 (strict monochrome zinc/graphite architectural palette)
- **Database & ORM:** PostgreSQL + Prisma ORM
- **Validation:** Zod on all API mutations and query filters
- **Charts:** Recharts (dynamically imported)

## Key Features

- **Server-backed live timer:** Persists `startTime` in PostgreSQL so active timers stay accurate across page refreshes and devices, calculating billable earnings in real time. Switching projects atomically stops the running session and starts the next.
- **Per-project hourly rates with immutable snapshots:** Every `TimeEntry` records `hourlyRateCentsSnapshot` at session start/creation. Updating a project's hourly rate later never alters historical billing records.
- **Integer-cents financial precision:** Hourly rates, session earnings, tax basis points, and invoice totals use integer/BigInt arithmetic to avoid floating-point billing drift.
- **Analytics overview:** Dynamically imported Recharts visualizations for 14-day daily hours logged and 30-day earnings per project, plus uninvoiced balances by client.
- **Time logs & CSV export:** Debounced search, client/project/date/status filters, manual time entry creation, inline editing (with invoiced-entry locks), and RFC-4180 CSV export.
- **End-to-end invoicing:** Groups uninvoiced billable sessions by client, links entries atomically in a transaction, tracks Draft / Sent / Paid statuses, and renders a print-ready A4 PDF layout (`window.print()`).

## Local Development

1. Configure PostgreSQL in `.env` (see `.env.example` or start Postgres via `docker compose up -d`).
2. Install dependencies, push schema, and seed demo data:

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
```

3. Start the development server:

```bash
npm run dev
```

Demo account credentials (also available via the one-click **Open live demo** button):
- Email: `demo@chronoquire.app`
- Password: `demo1234`
