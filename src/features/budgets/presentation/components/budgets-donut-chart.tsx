"use client";

import { Cell, Pie, PieChart } from "recharts";
import type { BudgetSummaryItemDto } from "@/features/budgets/application";

export interface BudgetsDonutChartProps {
  readonly budgets: readonly BudgetSummaryItemDto[];
  readonly formattedTotalSpent: string;
  readonly formattedTotalLimit: string;
}

const EMPTY_RING_DATA = [{ name: "Empty", value: 1, fill: "#F2F2F2" }];

export function BudgetsDonutChart({
  budgets,
  formattedTotalSpent,
  formattedTotalLimit,
}: BudgetsDonutChartProps) {
  const hasBudgets = budgets.length > 0;

  const chartData = hasBudgets
    ? budgets.map((budget) => ({
        name: budget.category,
        value: budget.maximumCents,
        fill: budget.themeHex,
      }))
    : EMPTY_RING_DATA;

  return (
    <div
      className="relative mx-auto flex h-[240px] w-[240px] items-center justify-center"
      role="img"
      aria-label={`Budgets breakdown: ${formattedTotalSpent} spent of ${formattedTotalLimit} limit`}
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
          {formattedTotalSpent}
        </span>
        <span className="mt-space-100 max-w-[120px] truncate text-preset-5 text-grey-500">
          of {formattedTotalLimit} limit
        </span>
      </div>
    </div>
  );
}
