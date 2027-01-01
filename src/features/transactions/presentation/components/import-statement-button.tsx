"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import type { CurrencyCode } from "@/shared/domain";
import type { PotMatchCandidate } from "@/features/transactions/domain";
import { ImportStatementDialog } from "./import-statement-dialog";

export interface ImportStatementButtonProps {
  readonly currencyCode: CurrencyCode;
  readonly pots?: readonly PotMatchCandidate[];
}

export function ImportStatementButton({
  currencyCode,
  pots = [],
}: ImportStatementButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-[53px] shrink-0 items-center justify-center gap-space-100 rounded-lg border border-beige-500 bg-white px-space-200 text-preset-4-bold text-grey-900 transition-colors hover:border-grey-900 hover:bg-beige-100/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
      >
        <Upload className="size-4" aria-hidden="true" />
        <span>Import Statement</span>
      </button>

      <ImportStatementDialog
        open={open}
        onOpenChange={setOpen}
        currencyCode={currencyCode}
        pots={pots}
      />
    </>
  );
}
