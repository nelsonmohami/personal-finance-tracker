"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { EditBalanceDialog } from "./edit-balance-dialog";

export interface BalanceSummaryCardsProps {
  readonly formattedCurrent: string;
  readonly formattedIncome: string;
  readonly formattedExpenses: string;
  readonly currentCents?: number;
  readonly incomeCents?: number;
  readonly expensesCents?: number;
  readonly currencySymbol?: string;
  readonly periodLabel?: string;
}

export function BalanceSummaryCards({
  formattedCurrent,
  formattedIncome,
  formattedExpenses,
  currentCents,
  incomeCents,
  expensesCents,
  currencySymbol,
  periodLabel,
}: BalanceSummaryCardsProps) {
  const [editOpen, setEditOpen] = useState(false);

  const canEdit =
    currentCents !== undefined &&
    incomeCents !== undefined &&
    expensesCents !== undefined &&
    currencySymbol !== undefined;

  return (
    <>
      <section
        aria-label="Account balance summary"
        className="grid grid-cols-1 gap-space-150 md:grid-cols-3 md:gap-space-300"
      >
        <div className="flex flex-col gap-space-150 rounded-xl bg-grey-900 p-space-250 text-white md:p-space-300">
          <div className="flex items-center justify-between gap-space-100">
            <span className="text-preset-4 text-white/90">Current Balance</span>
            {canEdit ? (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                aria-label="Update account balance"
                className="inline-flex items-center gap-1 rounded-md px-space-100 py-0.5 text-preset-5 text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            ) : null}
          </div>
          <span className="truncate text-preset-1 tabular-nums">
            {formattedCurrent}
          </span>
        </div>

        <div className="flex flex-col gap-space-150 rounded-xl bg-white p-space-250 text-grey-900 md:p-space-300">
          <span className="text-preset-4 text-grey-500">
            {periodLabel ? `Income (${periodLabel})` : "Income"}
          </span>
          <span className="truncate text-preset-1 tabular-nums">
            {formattedIncome}
          </span>
        </div>

        <div className="flex flex-col gap-space-150 rounded-xl bg-white p-space-250 text-grey-900 md:p-space-300">
          <span className="text-preset-4 text-grey-500">
            {periodLabel ? `Expenses (${periodLabel})` : "Expenses"}
          </span>
          <span className="truncate text-preset-1 tabular-nums">
            {formattedExpenses}
          </span>
        </div>
      </section>

      {canEdit ? (
        <EditBalanceDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          currentCents={currentCents}
          incomeCents={incomeCents}
          expensesCents={expensesCents}
          currencySymbol={currencySymbol}
        />
      ) : null}
    </>
  );
}
