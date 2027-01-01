import { MonthSelector } from "@/shared/presentation/components/layout/month-selector";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import type { RecurringBillsListDto } from "@/features/recurring-bills/application";
import { BillsSummary } from "./bills-summary";
import { BillsTable } from "./bills-table";

export interface RecurringBillsViewProps {
  readonly data: RecurringBillsListDto;
}

export function RecurringBillsView({ data }: RecurringBillsViewProps) {
  return (
    <>
      <PageHeader
        title="Recurring Bills"
        action={
          <MonthSelector
            activeMonthKey={data.monthNavigation.activeMonthKey}
            activeMonthLabel={data.monthNavigation.activeMonthLabel}
            previousMonthKey={data.monthNavigation.previousMonthKey}
            nextMonthKey={data.monthNavigation.nextMonthKey}
            currentMonthKey={data.monthNavigation.currentMonthKey}
            isCurrentMonth={data.monthNavigation.isCurrentMonth}
          />
        }
      />
      <div className="flex flex-col gap-space-300 lg:flex-row lg:items-start">
        <BillsSummary summary={data.summary} />
        <BillsTable
          bills={data.bills}
          search={data.appliedFilters.search}
          sort={data.appliedFilters.sort}
          month={data.appliedFilters.month}
          totalBillsCount={data.summary.totalBillsCount}
        />
      </div>
    </>
  );
}
