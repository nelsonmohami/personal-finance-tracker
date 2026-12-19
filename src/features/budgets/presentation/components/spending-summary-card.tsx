"use client";

import type { BudgetsSummaryDto } from "@/features/budgets/application";
import { BudgetsDonutChart } from "./budgets-donut-chart";

export interface SpendingSummaryCardProps {
  readonly data: BudgetsSummaryDto;
}

export function SpendingSummaryCard({ data }: SpendingSummaryCardProps) {
  return (
    <section
      aria-labelledby="spending-summary-heading"
      className="flex flex-col gap-space-400 rounded-xl bg-white p-space-300 md:flex-row md:items-center md:p-space-400 xl:flex-col xl:items-stretch"
    >
      <div className="flex shrink-0 items-center justify-center py-space-100 md:w-1/2 xl:w-full">
        <BudgetsDonutChart
          budgets={data.budgets}
          formattedTotalSpent={data.formattedTotalSpent}
          formattedTotalLimit={data.formattedTotalLimit}
        />
      </div>

      <div className="flex flex-1 flex-col gap-space-300">
        <h2
          id="spending-summary-heading"
          className="text-preset-2 text-grey-900"
        >
          Spending Summary
        </h2>

        {data.budgets.length === 0 ? (
          <p className="text-preset-4 text-grey-500">
            No category budgets configured yet. Add a budget to track monthly
            spending against your limits.
          </p>
        ) : (
          <ul className="divide-y divide-grey-100">
            {data.budgets.map((budget) => (
              <li
                key={budget.id}
                className="flex items-center justify-between gap-space-200 py-space-200 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-space-200">
                  <span
                    className="h-[21px] w-1 shrink-0 rounded-full"
                    style={{ backgroundColor: budget.themeHex }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-preset-4 text-grey-500">
                    {budget.category}
                  </span>
                </div>

                <div className="flex shrink-0 items-baseline gap-space-100 tabular-nums">
                  <span className="text-preset-3 text-grey-900">
                    {budget.formattedSpent}
                  </span>
                  <span className="text-preset-5 text-grey-500">
                    of {budget.formattedMaximum}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
