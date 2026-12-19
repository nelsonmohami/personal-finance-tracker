"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Cell, Pie, PieChart } from "recharts";
import type { OverviewBudgetsDto } from "@/features/overview/application";

export interface BudgetsWidgetProps {
  readonly budgets: OverviewBudgetsDto;
}

const EMPTY_RING_DATA = [{ name: "Empty", value: 1, fill: "#F2F2F2" }];

export function BudgetsWidget({ budgets }: BudgetsWidgetProps) {
  const hasBudgets = budgets.chartSlices.length > 0;
  const chartData = hasBudgets
    ? budgets.chartSlices.map((slice) => ({
        name: slice.category,
        value: slice.maximumCents,
        fill: slice.themeHex,
      }))
    : EMPTY_RING_DATA;

  return (
    <section
      aria-labelledby="overview-budgets-heading"
      className="flex flex-col gap-space-250 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      <div className="flex items-center justify-between gap-space-200">
        <h2
          id="overview-budgets-heading"
          className="text-preset-2 text-grey-900"
        >
          Budgets
        </h2>
        <Link
          href="/budgets"
          className="inline-flex items-center gap-space-150 text-preset-4 text-grey-500 transition-colors hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:rounded"
        >
          <span>See Details</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex flex-col items-center gap-space-200 py-space-100 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="relative flex h-[240px] w-[240px] shrink-0 items-center justify-center"
          role="img"
          aria-label={`Budgets breakdown: ${budgets.formattedTotalSpent} spent of ${budgets.formattedTotalLimit} limit`}
        >
          <PieChart width={240} height={240}>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              startAngle={90}
              endAngle={-270}
              innerRadius={80}
              outerRadius={120}
              stroke="none"
              isAnimationActive={false}
            >
              {chartData.map((entry, index) => (
                <Cell key={`outer-${entry.name}-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              startAngle={90}
              endAngle={-270}
              innerRadius={64}
              outerRadius={80}
              stroke="none"
              fillOpacity={0.75}
              isAnimationActive={false}
            >
              {chartData.map((entry, index) => (
                <Cell key={`inner-${entry.name}-${index}`} fill={entry.fill} />
              ))}
            </Pie>
          </PieChart>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-space-400 text-center">
            <span className="max-w-[120px] truncate text-preset-1 text-grey-900 tabular-nums">
              {budgets.formattedTotalSpent}
            </span>
            <span className="mt-space-100 max-w-[120px] truncate text-preset-5 text-grey-500">
              of {budgets.formattedTotalLimit} limit
            </span>
          </div>
        </div>

        {budgets.topCategories.length === 0 ? (
          <p className="text-center text-preset-4 text-grey-500 sm:text-left">
            No budgets configured yet. Add a budget to track monthly category
            spending.
          </p>
        ) : (
          <ul className="grid w-full grid-cols-2 gap-space-200 sm:flex sm:w-auto sm:min-w-[112px] sm:flex-col">
            {budgets.topCategories.map((item) => (
              <li
                key={item.id}
                className="flex min-w-0 items-center gap-space-200"
              >
                <span
                  className="h-11 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: item.themeHex }}
                  aria-hidden="true"
                />
                <div className="flex min-w-0 flex-col gap-space-50">
                  <span className="truncate text-preset-5 text-grey-500">
                    {item.category}
                  </span>
                  <span className="truncate text-preset-4-bold text-grey-900 tabular-nums">
                    {item.formattedMaximum}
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
