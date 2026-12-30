"use client";

import { useState, useTransition } from "react";
import { TRANSACTION_CATEGORIES } from "@/shared/domain";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { Input } from "@/shared/presentation/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/presentation/components/ui/select";
import { toast } from "@/shared/presentation/components/ui/sonner";
import { cn } from "@/shared/presentation/lib/utils";
import type {
  TransactionDto,
  TransactionType,
} from "@/features/transactions/application";
import {
  createTransactionAction,
  updateTransactionAction,
} from "../actions/transaction.actions";
import { transactionFormSchema } from "../schemas/transaction.schema";

export interface TransactionFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly mode: "create" | "edit";
  readonly transaction?: TransactionDto | null;
  readonly currencySymbol: string;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDateInputValue(dateIso?: string): string {
  if (!dateIso) {
    return getTodayDateString();
  }
  return dateIso.slice(0, 10);
}

function TransactionFormInner({
  mode,
  transaction,
  currencySymbol,
  onClose,
}: {
  readonly mode: "create" | "edit";
  readonly transaction?: TransactionDto | null;
  readonly currencySymbol: string;
  readonly onClose: () => void;
}) {
  const isEdit = mode === "edit" && transaction != null;

  const [type, setType] = useState<TransactionType>(
    isEdit ? (transaction.isCredit ? "income" : "expense") : "expense",
  );
  const [name, setName] = useState<string>(isEdit ? transaction.name : "");
  const [category, setCategory] = useState<string>(
    isEdit ? transaction.category : TRANSACTION_CATEGORIES[0],
  );
  const [amount, setAmount] = useState<string>(
    isEdit ? (Math.abs(transaction.amountCents) / 100).toFixed(2) : "",
  );
  const [date, setDate] = useState<string>(
    isEdit ? getDateInputValue(transaction.dateIso) : getTodayDateString(),
  );
  const [recurring, setRecurring] = useState<boolean>(
    isEdit ? transaction.recurring : false,
  );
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

    const parsed = transactionFormSchema.safeParse({
      type,
      name,
      category,
      amount,
      date,
      recurring,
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
        const result = isEdit
          ? await updateTransactionAction(transaction.id, parsed.data)
          : await createTransactionAction(parsed.data);

        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {});
          const errorMessage =
            result.error ??
            (result.fieldErrors
              ? Object.values(result.fieldErrors)[0]
              : "Could not save transaction. Please check the form and try again.");
          if (result.error) {
            setFormError(result.error);
          }
          toast.error(errorMessage);
          return;
        }

        toast.success(
          isEdit
            ? `Updated "${parsed.data.name}".`
            : `Added "${parsed.data.name}".`,
        );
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
        {/* Expense / Income Toggle */}
        <div className="flex flex-col gap-space-50">
          <span className="text-preset-5-bold text-grey-500">
            Transaction Type
          </span>
          <div
            role="radiogroup"
            aria-label="Transaction type"
            className="grid grid-cols-2 gap-space-100 rounded-lg bg-beige-100 p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={type === "expense"}
              disabled={isPending}
              onClick={() => {
                setType("expense");
                clearFieldError("amount");
              }}
              className={cn(
                "h-10 rounded-md text-preset-4-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900",
                type === "expense"
                  ? "bg-grey-900 text-white"
                  : "text-grey-500 hover:text-grey-900",
              )}
            >
              Expense
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={type === "income"}
              disabled={isPending}
              onClick={() => {
                setType("income");
                clearFieldError("amount");
              }}
              className={cn(
                "h-10 rounded-md text-preset-4-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900",
                type === "income"
                  ? "bg-green text-white"
                  : "text-grey-500 hover:text-grey-900",
              )}
            >
              Income
            </button>
          </div>
        </div>

        {/* Name */}
        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="transaction-name-input"
            className="text-preset-5-bold text-grey-500"
          >
            Recipient / Sender
          </label>
          <Input
            id="transaction-name-input"
            type="text"
            maxLength={80}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearFieldError("name");
            }}
            placeholder={
              type === "income" ? "e.g. Monthly Salary" : "e.g. Checkers Groceries"
            }
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={
              fieldErrors.name ? "transaction-name-error" : undefined
            }
            disabled={isPending}
          />
          {fieldErrors.name ? (
            <p
              id="transaction-name-error"
              role="alert"
              className="text-preset-5 text-red"
            >
              {fieldErrors.name}
            </p>
          ) : null}
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 gap-space-200 sm:grid-cols-2">
          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="transaction-amount-input"
              className="text-preset-5-bold text-grey-500"
            >
              Amount
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-space-250 top-1/2 -translate-y-1/2 text-preset-4 text-beige-500"
              >
                {currencySymbol}
              </span>
              <Input
                id="transaction-amount-input"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  clearFieldError("amount");
                }}
                placeholder="0.00"
                aria-invalid={Boolean(fieldErrors.amount)}
                aria-describedby={
                  fieldErrors.amount ? "transaction-amount-error" : undefined
                }
                disabled={isPending}
                className="pl-space-500 tabular-nums"
              />
            </div>
            {fieldErrors.amount ? (
              <p
                id="transaction-amount-error"
                role="alert"
                className="text-preset-5 text-red"
              >
                {fieldErrors.amount}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="transaction-date-input"
              className="text-preset-5-bold text-grey-500"
            >
              Date
            </label>
            <Input
              id="transaction-date-input"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                clearFieldError("date");
              }}
              aria-invalid={Boolean(fieldErrors.date)}
              aria-describedby={
                fieldErrors.date ? "transaction-date-error" : undefined
              }
              disabled={isPending}
            />
            {fieldErrors.date ? (
              <p
                id="transaction-date-error"
                role="alert"
                className="text-preset-5 text-red"
              >
                {fieldErrors.date}
              </p>
            ) : null}
          </div>
        </div>

        {/* Category */}
        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="transaction-category-select"
            className="text-preset-5-bold text-grey-500"
          >
            Category
          </label>
          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value);
              clearFieldError("category");
            }}
            disabled={isPending}
          >
            <SelectTrigger
              id="transaction-category-select"
              aria-invalid={Boolean(fieldErrors.category)}
              className="w-full"
            >
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {TRANSACTION_CATEGORIES.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldErrors.category ? (
            <p role="alert" className="text-preset-5 text-red">
              {fieldErrors.category}
            </p>
          ) : null}
        </div>

        {/* Recurring Toggle */}
        <label
          htmlFor="transaction-recurring-checkbox"
          className="flex cursor-pointer items-start gap-space-150 rounded-lg border border-grey-100 bg-beige-100/60 p-space-150"
        >
          <input
            id="transaction-recurring-checkbox"
            type="checkbox"
            checked={recurring}
            onChange={(event) => setRecurring(event.target.checked)}
            disabled={isPending}
            className="mt-0.5 size-4 rounded border-beige-500 accent-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-preset-4-bold text-grey-900">
              Recurring monthly bill
            </span>
            <span className="text-preset-5 text-grey-500">
              Include this transaction in your Recurring Bills tracker.
            </span>
          </span>
        </label>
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
        {isPending
          ? isEdit
            ? "Saving Changes..."
            : "Adding Transaction..."
          : isEdit
            ? "Save Changes"
            : "Add Transaction"}
      </button>
    </form>
  );
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  mode,
  transaction,
  currencySymbol,
}: TransactionFormDialogProps) {
  const isEdit = mode === "edit" && transaction != null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            {isEdit ? "Edit Transaction" : "Add New Transaction"}
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            {isEdit
              ? "Update this transaction’s details. Your account balance and budgets will update automatically."
              : "Record an expense or income entry. Your account balance, budgets, and recurring bills will stay in sync."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <TransactionFormInner
            key={isEdit ? transaction.id : "create-transaction"}
            mode={mode}
            transaction={transaction}
            currencySymbol={currencySymbol}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
