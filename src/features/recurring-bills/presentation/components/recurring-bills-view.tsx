import type { RecurringBillsListDto } from "@/features/recurring-bills/application";
import { BillsSummary } from "./bills-summary";
import { BillsTable } from "./bills-table";

export interface RecurringBillsViewProps {
  readonly data: RecurringBillsListDto;
}

export function RecurringBillsView({ data }: RecurringBillsViewProps) {
  return (
    <div className="flex flex-col gap-space-300 lg:flex-row lg:items-start">
      <BillsSummary summary={data.summary} />
      <BillsTable
        bills={data.bills}
        search={data.appliedFilters.search}
        sort={data.appliedFilters.sort}
        totalBillsCount={data.summary.totalBillsCount}
      />
    </div>
  );
}
