import { Prisma } from "@prisma/client";
import { timeEntryQuerySchema } from "./validation";

export function buildTimeEntryFilter(userId: string, searchParams: URLSearchParams) {
  const raw = {
    search: searchParams.get("search") || undefined,
    projectId: searchParams.get("projectId") || undefined,
    clientId: searchParams.get("clientId") || undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
    status: searchParams.get("status") || "all",
    limit: searchParams.get("limit") || "100",
  };

  const parsed = timeEntryQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues.map((i) => i.message).join("; "), where: null, limit: 100 };
  }

  const { search, projectId, clientId, from, to, status, limit } = parsed.data;

  const where: Prisma.TimeEntryWhereInput = {
    userId,
  };

  if (projectId && projectId !== "all") {
    where.projectId = projectId;
  }

  if (clientId && clientId !== "all") {
    where.project = { clientId };
  }

  if (from || to) {
    const startRange: Prisma.DateTimeFilter = {};
    if (from) {
      const fromDate = new Date(`${from}T00:00:00.000Z`);
      if (!Number.isNaN(fromDate.getTime())) {
        startRange.gte = fromDate;
      }
    }
    if (to) {
      const toDate = new Date(`${to}T23:59:59.999Z`);
      if (!Number.isNaN(toDate.getTime())) {
        startRange.lte = toDate;
      }
    }
    if (Object.keys(startRange).length > 0) {
      where.startTime = startRange;
    }
  }

  if (status === "uninvoiced") {
    where.billable = true;
    where.invoiceId = null;
    where.endTime = { not: null };
  } else if (status === "invoiced") {
    where.invoiceId = { not: null };
  } else if (status === "nonbillable") {
    where.billable = false;
  }

  if (search) {
    where.OR = [
      { description: { contains: search, mode: "insensitive" } },
      { project: { name: { contains: search, mode: "insensitive" } } },
      { project: { code: { contains: search, mode: "insensitive" } } },
      { project: { client: { name: { contains: search, mode: "insensitive" } } } },
      { project: { client: { company: { contains: search, mode: "insensitive" } } } },
    ];
  }

  return { error: null, where, limit };
}
