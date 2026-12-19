"use client";

import Link from "next/link";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/presentation/components/ui/dropdown-menu";
import { TransactionAvatar } from "@/shared/presentation/components/ui/transaction-avatar";
import type { BudgetSummaryItemDto } from "@/features/budgets/application";

export interface BudgetCardProps {
  readonly budget: BudgetSummaryItemDto;
  readonly onEdit: (budget: BudgetSummaryItemDto) => void;
  readonly onDelete: (budget: BudgetSummaryItemDto) => void;
}

export function BudgetCard({ budget, onEdit, onDelete }: BudgetCardProps) {
  const clampedPercent = Math.max(0, Math.min(100, budget.fillPercentage));
  const seeAllHref = `/transactions?category=${encodeURIComponent(budget.category)}`;

  return (
    <article
      aria-labelledby={`budget-heading-${budget.id}`}
      className="flex flex-col gap-space-250 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-space-200">
        <div className="flex min-w-0 items-center gap-space-200">
          <span
            className="size-4 shrink-0 rounded-full"
            style={{ backgroundColor: budget.themeHex }}
            aria-hidden="true"
          />
          <h2
            id={`budget-heading-${budget.id}`}
            className="truncate text-preset-2 text-grey-900"
          >
            {budget.category}
          </h2>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Budget actions for ${budget.category}`}
              className="inline-flex size-8 items-center justify-center rounded-md text-grey-300 transition-colors hover:bg-beige-100 hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900"
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-[156px] rounded-lg border border-grey-100 bg-white p-space-100 shadow-lg"
          >
            <DropdownMenuItem
              onSelect={() => onEdit(budget)}
              className="rounded-md px-space-200 py-space-150 text-preset-4 text-grey-900 focus:bg-beige-100"
            >
              Edit Budget
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-space-50 bg-grey-100" />
            <DropdownMenuItem
              onSelect={() => onDelete(budget)}
              className="rounded-md px-space-200 py-space-150 text-preset-4 text-red focus:bg-red/10 focus:text-red"
            >
              Delete Budget
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Spending progress */}
      <div className="flex flex-col gap-space-200">
        <p className="text-preset-4 text-grey-500">
          Maximum of {budget.formattedMaximum}
        </p>

        <div
          role="progressbar"
          aria-label={`${budget.category} budget spent`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clampedPercent)}
          className="h-8 w-full overflow-hidden rounded bg-beige-100 p-1"
        >
          <div
            className="h-full rounded transition-all duration-300"
            style={{
              width: `${clampedPercent}%`,
              backgroundColor: budget.themeHex,
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-space-200">
          <div className="flex items-center gap-space-200">
            <span
              className="h-11 w-1 shrink-0 rounded-full"
              style={{ backgroundColor: budget.themeHex }}
              aria-hidden="true"
            />
            <div className="flex flex-col gap-space-50">
              <span className="text-preset-5 text-grey-500">Spent</span>
              <span className="text-preset-4-bold text-grey-900 tabular-nums">
                {budget.formattedSpent}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-space-200">
            <span
              className="h-11 w-1 shrink-0 rounded-full bg-beige-100"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-space-50">
              <span className="text-preset-5 text-grey-500">Remaining</span>
              <span className="text-preset-4-bold text-grey-900 tabular-nums">
                {budget.formattedRemaining}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Latest Spending */}
      <div className="flex flex-col gap-space-250 rounded-xl bg-beige-100 p-space-200 md:p-space-250">
        <div className="flex items-center justify-between gap-space-200">
          <h3 className="text-preset-3 text-grey-900">Latest Spending</h3>
          <Link
            href={seeAllHref}
            className="inline-flex items-center gap-space-150 text-preset-4 text-grey-500 transition-colors hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:rounded"
          >
            <span>See All</span>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {budget.latestTransactions.length === 0 ? (
          <p className="text-preset-4 text-grey-500">
            No transactions recorded in {budget.category} yet.
          </p>
        ) : (
          <ul className="divide-y divide-grey-500/15">
            {budget.latestTransactions.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-space-200 py-space-150 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-space-200">
                  <TransactionAvatar
                    src={tx.avatar}
                    name={tx.name}
                    className="hidden sm:inline-flex"
                  />
                  <span className="truncate text-preset-5-bold text-grey-900">
                    {tx.name}
                  </span>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-space-50 tabular-nums">
                  <span
                    className={
                      tx.isCredit
                        ? "text-preset-5-bold text-green"
                        : "text-preset-5-bold text-grey-900"
                    }
                  >
                    {tx.formattedAmount}
                  </span>
                  <span className="text-preset-5 text-grey-500">
                    {tx.formattedDate}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
