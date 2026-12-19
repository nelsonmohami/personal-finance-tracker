"use client";

import { useState, useTransition } from "react";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { toast } from "@/shared/presentation/components/ui/sonner";
import type { PotDto } from "@/features/pots/application";
import { deletePotAction } from "../actions/pot.actions";

export interface DeletePotDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly pot: PotDto | null;
}

export function DeletePotDialog({
  open,
  onOpenChange,
  pot,
}: DeletePotDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!pot) {
    return null;
  }

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const result = await deletePotAction(pot.id);
      if (result.ok) {
        toast.success(
          pot.totalCents > 0
            ? `Deleted "${pot.name}" and returned ${pot.formattedTotal} to your balance.`
            : `Deleted "${pot.name}" pot.`,
        );
        onOpenChange(false);
        return;
      }
      const message = result.error ?? "Failed to delete pot.";
      setError(message);
      toast.error(message);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            Delete &lsquo;{pot.name}&rsquo;?
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            Are you sure you want to delete this pot? This action cannot be
            reversed, and all the data inside it will be removed forever.
            {pot.totalCents > 0
              ? ` Your saved ${pot.formattedTotal} will be returned to your current balance.`
              : ""}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red/30 bg-red/10 px-space-200 py-space-150 text-preset-4 text-red"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-space-150">
          <Button
            type="button"
            disabled={isPending}
            onClick={handleDelete}
            className="h-[53px] w-full rounded-lg bg-red text-preset-4-bold text-white hover:bg-red/85 focus-visible:ring-2 focus-visible:ring-red focus-visible:ring-offset-2"
          >
            {isPending ? "Deleting..." : "Yes, Confirm Deletion"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            className="h-10 w-full text-preset-4 text-grey-500 hover:bg-transparent hover:text-grey-900"
          >
            No, Go Back
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
