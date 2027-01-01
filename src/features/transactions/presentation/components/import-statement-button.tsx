"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { PageActionButton } from "@/shared/presentation/components/ui/page-action-button";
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
      <PageActionButton
        variant="outline"
        icon={<Upload className="size-4" />}
        label="Import Statement"
        onClick={() => setOpen(true)}
      />

      <ImportStatementDialog
        open={open}
        onOpenChange={setOpen}
        currencyCode={currencyCode}
        pots={pots}
      />
    </>
  );
}
