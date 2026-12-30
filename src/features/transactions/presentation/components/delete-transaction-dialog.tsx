"use client";

import { useState, useTransition } from "react";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { toast } from "@/shared/presentation/components/ui/sonner";
import type { TransactionDto } from "@/features/transactions/application";
import { deleteTransactionAction } from "../actions/transaction.actions";

export interface DeleteTransactionDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly transaction: TransactionDto | null;
}

export function DeleteTransactionDialog({
  open,
  onOpenChange,
  transaction,
}: DeleteTransactionDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { start, done } = useNavigationProgress();

  function handleConfirm() {
    if (!transaction) {
      return;
    }

    setError(null);
    start();
    startTransition(async () => {
      try {
        const result = await deleteTransactionAction(transaction.id);
        if (!result.ok) {
          const message = result.error ?? "Failed to delete transaction.";
          setError(message);
          toast.error(message);
          return;
        }
        toast.success(`Deleted "${transaction.name}".`);
        onOpenChange(false);
      } catch {
        const fallback = "Something went wrong. Please try again.";
        setError(fallback);
        toast.error(fallback);
      } finally {
        done();
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            Delete &lsquo;{transaction?.name ?? ""}&rsquo;?
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            Are you sure you want to delete this transaction (
            {transaction?.formattedAmount ?? ""})? This action cannot be
            reversed, and your account balance will be adjusted automatically.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <p role="alert" className="text-preset-5 text-red">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col gap-space-200">
          <button
            type="button"
            disabled={isPending}
            onClick={handleConfirm}
            className="h-[53px] w-full rounded-lg bg-red px-space-200 text-preset-4-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Deleting..." : "Yes, Confirm Deletion"}
          </button>

          <button
            type="button"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            className="h-[44px] w-full rounded-lg text-preset-4 text-grey-500 transition-colors hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
          >
            No, Go Back
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
