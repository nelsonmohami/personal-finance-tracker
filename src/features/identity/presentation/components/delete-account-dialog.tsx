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
import { Input } from "@/shared/presentation/components/ui/input";
import { toast } from "@/shared/presentation/components/ui/sonner";
import { deleteAccountAction } from "../actions/profile.actions";

export interface DeleteAccountDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly accountEmail: string;
}

export function DeleteAccountDialog({
  open,
  onOpenChange,
  accountEmail,
}: DeleteAccountDialogProps) {
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { start, done } = useNavigationProgress();

  const matches =
    confirmationEmail.trim().toLowerCase() === accountEmail.toLowerCase();

  function handleConfirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!matches) {
      setError("Please type your exact account email to confirm.");
      return;
    }

    setError(null);
    start();
    startTransition(async () => {
      try {
        const result = await deleteAccountAction({ confirmationEmail });
        if (result && !result.ok) {
          const message =
            result.error ??
            result.fieldErrors?.confirmationEmail ??
            "Could not delete account.";
          setError(message);
          toast.error(message);
          done();
        }
      } catch (err) {
        // Next.js redirect() throws a special error with NEXT_REDIRECT digest
        if (
          err &&
          typeof err === "object" &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
        ) {
          throw err;
        }
        const fallback = "Something went wrong. Please try again.";
        setError(fallback);
        toast.error(fallback);
        done();
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setConfirmationEmail("");
          setError(null);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            Delete Account?
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            This action is permanent and cannot be undone. Your profile,
            balances, transactions, budgets, and savings pots will be
            permanently erased. Type{" "}
            <strong className="font-bold text-grey-900">{accountEmail}</strong>{" "}
            below to confirm.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirm} className="flex flex-col gap-space-250">
          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="delete-account-email-input"
              className="text-preset-5-bold text-grey-500"
            >
              Confirm Account Email
            </label>
            <Input
              id="delete-account-email-input"
              type="email"
              placeholder={accountEmail}
              value={confirmationEmail}
              onChange={(event) => {
                setConfirmationEmail(event.target.value);
                if (error) setError(null);
              }}
              aria-invalid={Boolean(error)}
            />
            {error ? (
              <p role="alert" className="text-preset-5 text-red">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-space-150">
            <button
              type="submit"
              disabled={isPending || !matches}
              className="h-[53px] w-full rounded-lg bg-red px-space-200 text-preset-4-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? "Deleting Account..." : "Yes, Delete My Account"}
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
        </form>
      </DialogContent>
    </Dialog>
  );
}
