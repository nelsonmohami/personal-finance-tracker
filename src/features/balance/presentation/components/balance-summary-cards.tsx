export interface BalanceSummaryCardsProps {
  readonly formattedCurrent: string;
  readonly formattedIncome: string;
  readonly formattedExpenses: string;
}

export function BalanceSummaryCards({
  formattedCurrent,
  formattedIncome,
  formattedExpenses,
}: BalanceSummaryCardsProps) {
  return (
    <section
      aria-label="Account balance summary"
      className="grid grid-cols-1 gap-space-150 md:grid-cols-3 md:gap-space-300"
    >
      <div className="flex flex-col gap-space-150 rounded-xl bg-grey-900 p-space-250 text-white md:p-space-300">
        <span className="text-preset-4 text-white/90">Current Balance</span>
        <span className="truncate text-preset-1 tabular-nums">
          {formattedCurrent}
        </span>
      </div>

      <div className="flex flex-col gap-space-150 rounded-xl bg-white p-space-250 text-grey-900 md:p-space-300">
        <span className="text-preset-4 text-grey-500">Income</span>
        <span className="truncate text-preset-1 tabular-nums">
          {formattedIncome}
        </span>
      </div>

      <div className="flex flex-col gap-space-150 rounded-xl bg-white p-space-250 text-grey-900 md:p-space-300">
        <span className="text-preset-4 text-grey-500">Expenses</span>
        <span className="truncate text-preset-1 tabular-nums">
          {formattedExpenses}
        </span>
      </div>
    </section>
  );
}
