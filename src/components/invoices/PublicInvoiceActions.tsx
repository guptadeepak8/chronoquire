"use client";

import { Button } from "@/components/ui/primitives";

export function PublicInvoiceActions({
  paymentUrl,
  isPaid,
}: {
  paymentUrl: string | null;
  isPaid: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      {paymentUrl && !isPaid && (
        <a
          href={paymentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center rounded-md bg-[#18181B] px-4 text-sm font-medium text-[#FAFAFA] hover:bg-[#27272A]"
        >
          Pay now
        </a>
      )}
      <Button size="sm" variant="secondary" onClick={() => window.print()}>
        Print / Save PDF
      </Button>
    </div>
  );
}
