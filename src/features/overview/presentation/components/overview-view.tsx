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
        <div data-tour="pots">
          <PotsWidget pots={data.pots} />
        </div>
        <div data-tour="transactions">
          <TransactionsWidget transactions={data.transactions} />
        </div>
      </div>

      <div className="flex flex-col gap-space-300">
        <div data-tour="budgets">
          <BudgetsWidget budgets={data.budgets} />
        </div>
        <div data-tour="bills">
          <BillsWidget recurringBills={data.recurringBills} />
        </div>
      </div>
    </div>
  );
}
