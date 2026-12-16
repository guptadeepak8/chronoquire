import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";
import { buildTimeEntryFilter } from "@/lib/time-entry-query";
import {
  calculateEarnedCents,
  formatDecimalHours,
  getEffectiveDurationSeconds,
} from "@/lib/money";
import { buildTimeEntriesCsv } from "@/lib/csv";

export async function GET(request: Request) {
  const { user, error } = await requireApiUser();
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const built = buildTimeEntryFilter(user.id, searchParams);
    if (built.error || !built.where) {
      return NextResponse.json({ error: built.error || "Invalid query" }, { status: 400 });
    }

    const entries = await prisma.timeEntry.findMany({
      where: built.where,
      orderBy: { startTime: "desc" },
      take: 2000,
      include: {
        project: {
          select: {
            name: true,
            client: { select: { name: true, company: true, currency: true } },
          },
        },
        invoice: { select: { invoiceNumber: true } },
      },
    });

    const rows = entries.map((entry) => {
      const secs = getEffectiveDurationSeconds(entry);
      const earnedCents = entry.billable
        ? calculateEarnedCents(secs, entry.hourlyRateCentsSnapshot)
        : 0;
      const startIso = entry.startTime.toISOString();
      const endIso = entry.endTime ? entry.endTime.toISOString() : "Running";

      return {
        date: startIso.slice(0, 10),
        client: entry.project.client.company || entry.project.client.name,
        project: entry.project.name,
        description: entry.description || "",
        startTime: startIso,
        endTime: endIso,
        durationHours: formatDecimalHours(secs),
        rateDollars: `${entry.project.client.currency || "USD"} ${(entry.hourlyRateCentsSnapshot / 100).toFixed(2)}`,
        billable: entry.billable ? "Yes" : "No",
        earnedDollars: `${entry.project.client.currency || "USD"} ${(earnedCents / 100).toFixed(2)}`,
        invoiceNumber: entry.invoice?.invoiceNumber ?? "",
      };
    });

    const csv = buildTimeEntriesCsv(rows);
    const today = new Date().toISOString().slice(0, 10);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="chronoquire-timesheet-${today}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/time-entries/export error:", err);
    return NextResponse.json({ error: "Failed to export CSV" }, { status: 500 });
  }
}
