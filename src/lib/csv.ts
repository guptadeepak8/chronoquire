function escapeCsvCell(value: string | number | boolean | null | undefined, sanitizeFormula = false): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (sanitizeFormula && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface CsvTimeRow {
  date: string;
  client: string;
  project: string;
  description: string;
  startTime: string;
  endTime: string;
  durationHours: string;
  rateDollars: string;
  billable: string;
  earnedDollars: string;
  invoiceNumber: string;
}

export function buildTimeEntriesCsv(rows: CsvTimeRow[]): string {
  const headers = [
    "Date",
    "Client",
    "Project",
    "Description",
    "Start",
    "End",
    "Duration (Hours)",
    "Rate (USD/hr)",
    "Billable",
    "Earned (USD)",
    "Invoice",
  ];

  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        escapeCsvCell(r.date),
        escapeCsvCell(r.client, true),
        escapeCsvCell(r.project, true),
        escapeCsvCell(r.description, true),
        escapeCsvCell(r.startTime),
        escapeCsvCell(r.endTime),
        escapeCsvCell(r.durationHours),
        escapeCsvCell(r.rateDollars),
        escapeCsvCell(r.billable),
        escapeCsvCell(r.earnedDollars),
        escapeCsvCell(r.invoiceNumber, true),
      ].join(",")
    ),
  ];

  return lines.join("\r\n");
}
