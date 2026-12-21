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
import { updateAccountBalanceAction } from "../actions/balance.actions";
import { updateBalanceFormSchema } from "../schemas/balance.schema";

export interface EditBalanceDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly currentCents: number;
  readonly incomeCents: number;
  readonly expensesCents: number;
  readonly currencySymbol: string;
}

function EditBalanceFormInner({
  currentCents,
  incomeCents,
  expensesCents,
  currencySymbol,
  onClose,
}: {
  readonly currentCents: number;
  readonly incomeCents: number;
  readonly expensesCents: number;
  readonly currencySymbol: string;
  readonly onClose: () => void;
}) {
  const [current, setCurrent] = useState((currentCents / 100).toFixed(2));
  const [income, setIncome] = useState((incomeCents / 100).toFixed(2));
  const [expenses, setExpenses] = useState((expensesCents / 100).toFixed(2));
  const [fieldErrors, setFieldErrors] = useState<
    Readonly<Record<string, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { start, done } = useNavigationProgress();

  function clearFieldError(field: string) {
    if (!fieldErrors[field]) {
      return;
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = updateBalanceFormSchema.safeParse({
      current,
      income,
      expenses,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    start();
    startTransition(async () => {
      try {
        const result = await updateAccountBalanceAction(parsed.data);
        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {});
          const errorMessage =
            result.error ??
            (result.fieldErrors
              ? Object.values(result.fieldErrors)[0]
              : "Could not update balance. Please try again.");
          if (result.error) {
            setFormError(result.error);
          }
          toast.error(errorMessage);
          return;
        }

        toast.success("Account balance updated.");
        onClose();
      } catch {
        const fallback = "Something went wrong. Please try again.";
        setFormError(fallback);
        toast.error(fallback);
      } finally {
        done();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-space-250" noValidate>
      <div className="flex flex-col gap-space-200">
        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="balance-current-input"
            className="text-preset-5-bold text-grey-500"
          >
            Current Balance
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-space-250 top-1/2 -translate-y-1/2 text-preset-4 text-beige-500"
            >
              {currencySymbol}
            </span>
            <Input
              id="balance-current-input"
              type="text"
              inputMode="decimal"
              value={current}
              onChange={(event) => {
                setCurrent(event.target.value);
                clearFieldError("current");
              }}
              placeholder="0.00"
              aria-invalid={Boolean(fieldErrors.current)}
              aria-describedby={
                fieldErrors.current ? "balance-current-error" : undefined
              }
              disabled={isPending}
              className="pl-space-500 tabular-nums"
            />
          </div>
          {fieldErrors.current ? (
            <p
              id="balance-current-error"
              role="alert"
              className="text-preset-5 text-red"
            >
              {fieldErrors.current}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="balance-income-input"
            className="text-preset-5-bold text-grey-500"
          >
            Total Income
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-space-250 top-1/2 -translate-y-1/2 text-preset-4 text-beige-500"
            >
              {currencySymbol}
            </span>
            <Input
              id="balance-income-input"
              type="text"
              inputMode="decimal"
              value={income}
              onChange={(event) => {
                setIncome(event.target.value);
                clearFieldError("income");
              }}
              placeholder="0.00"
              aria-invalid={Boolean(fieldErrors.income)}
              aria-describedby={
                fieldErrors.income ? "balance-income-error" : undefined
              }
              disabled={isPending}
              className="pl-space-500 tabular-nums"
            />
          </div>
          {fieldErrors.income ? (
            <p
              id="balance-income-error"
              role="alert"
              className="text-preset-5 text-red"
            >
              {fieldErrors.income}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="balance-expenses-input"
            className="text-preset-5-bold text-grey-500"
          >
            Total Expenses
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-space-250 top-1/2 -translate-y-1/2 text-preset-4 text-beige-500"
            >
              {currencySymbol}
            </span>
            <Input
              id="balance-expenses-input"
              type="text"
              inputMode="decimal"
              value={expenses}
              onChange={(event) => {
                setExpenses(event.target.value);
                clearFieldError("expenses");
              }}
              placeholder="0.00"
              aria-invalid={Boolean(fieldErrors.expenses)}
              aria-describedby={
                fieldErrors.expenses ? "balance-expenses-error" : undefined
              }
              disabled={isPending}
              className="pl-space-500 tabular-nums"
            />
          </div>
          {fieldErrors.expenses ? (
            <p
              id="balance-expenses-error"
              role="alert"
              className="text-preset-5 text-red"
            >
              {fieldErrors.expenses}
            </p>
          ) : null}
        </div>
      </div>

      {formError ? (
        <p role="alert" className="text-preset-5 text-red">
          {formError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="h-[53px] w-full rounded-lg bg-grey-900 px-space-200 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save Balance"}
      </button>
    </form>
  );
}

export function EditBalanceDialog({
  open,
  onOpenChange,
  currentCents,
  incomeCents,
  expensesCents,
  currencySymbol,
}: EditBalanceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            Update Account Balance
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            Set your starting balance or reconcile your current totals with your
            bank account. New transactions will automatically update these
            figures.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <EditBalanceFormInner
            key={`${currentCents}-${incomeCents}-${expensesCents}`}
            currentCents={currentCents}
            incomeCents={incomeCents}
            expensesCents={expensesCents}
            currencySymbol={currencySymbol}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

