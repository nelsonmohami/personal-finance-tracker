"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { PageActionButton } from "@/shared/presentation/components/ui/page-action-button";
import { TransactionFormDialog } from "./transaction-form-dialog";

export interface AddTransactionButtonProps {
  readonly currencySymbol: string;
  readonly label?: string;
}

export function AddTransactionButton({
  currencySymbol,
  label = "Add Transaction",
}: AddTransactionButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <PageActionButton
        icon={<Plus className="size-4" />}
        label={label}
        onClick={() => setOpen(true)}
      />

      <TransactionFormDialog
        open={open}
        onOpenChange={setOpen}
        mode="create"
        currencySymbol={currencySymbol}
      />
    </>
  );
}
