import type { DashboardOverviewDto } from "@/features/overview/application";
import { BillsWidget } from "./bills-widget";
import { BudgetsWidget } from "./budgets-widget";
import { PotsWidget } from "./pots-widget";
import { TransactionsWidget } from "./transactions-widget";

export interface OverviewViewProps {
  readonly data: DashboardOverviewDto;
}

export function OverviewView({ data }: OverviewViewProps) {
  return (
    <div className="grid grid-cols-1 items-start gap-space-300 xl:grid-cols-[minmax(0,608fr)_minmax(0,428fr)]">
      <div className="flex flex-col gap-space-300">
        <PotsWidget pots={data.pots} />
        <TransactionsWidget transactions={data.transactions} />
      </div>

      <div className="flex flex-col gap-space-300">
        <BudgetsWidget budgets={data.budgets} />
        <BillsWidget recurringBills={data.recurringBills} />
      </div>
    </div>
  );
}
