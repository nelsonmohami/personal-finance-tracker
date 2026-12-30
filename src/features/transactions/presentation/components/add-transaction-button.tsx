"use client";

import { useState } from "react";
import { TransactionFormDialog } from "./transaction-form-dialog";

export interface AddTransactionButtonProps {
  readonly currencySymbol: string;
  readonly label?: string;
}

export function AddTransactionButton({
  currencySymbol,
  label = "+ Add Transaction",
}: AddTransactionButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-[53px] shrink-0 items-center justify-center rounded-lg bg-grey-900 px-space-200 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
      >
        {label}
      </button>

      <TransactionFormDialog
        open={open}
        onOpenChange={setOpen}
        mode="create"
        currencySymbol={currencySymbol}
      />
    </>
  );
}
