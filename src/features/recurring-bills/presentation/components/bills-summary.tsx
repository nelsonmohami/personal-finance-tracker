import { ReceiptText } from "lucide-react";
import type { RecurringBillsSummaryDto } from "@/features/recurring-bills/application";

export interface BillsSummaryProps {
  readonly summary: RecurringBillsSummaryDto;
}

export function BillsSummary({ summary }: BillsSummaryProps) {
  return (
    <div className="flex flex-col gap-space-150 md:grid md:grid-cols-2 md:gap-space-300 lg:flex lg:w-[337px] lg:shrink-0 lg:flex-col lg:gap-space-300">
      {/* Total Bills Card */}
      <section
        aria-label="Total bills"
        className="flex items-center gap-space-250 rounded-xl bg-grey-900 p-space-300 text-white md:flex-col md:items-start md:justify-between md:gap-space-400"
      >
        <ReceiptText className="size-10 shrink-0 text-white" aria-hidden="true" />
        <div className="flex flex-col gap-space-150">
          <h2 className="text-preset-4 text-white">Total Bills</h2>
          <p className="text-preset-1 text-white">
            {summary.formattedTotalBills}
          </p>
        </div>
      </section>

      {/* Summary Breakdown Card */}
      <section
        aria-label="Bills summary"
        className="flex flex-col gap-space-250 rounded-xl bg-white p-space-250"
      >
        <h2 className="text-preset-3 text-grey-900">Summary</h2>

        <dl className="divide-y divide-grey-100">
          <div className="flex items-center justify-between gap-space-200 pb-space-200">
            <dt className="text-preset-5 text-grey-500">Paid Bills</dt>
            <dd className="text-preset-5-bold text-grey-900 whitespace-nowrap">
              {summary.paidCount} ({summary.formattedPaidTotal})
            </dd>
          </div>

          <div className="flex items-center justify-between gap-space-200 py-space-200">
            <dt className="text-preset-5 text-grey-500">Total Upcoming</dt>
            <dd className="text-preset-5-bold text-grey-900 whitespace-nowrap">
              {summary.upcomingCount} ({summary.formattedUpcomingTotal})
            </dd>
          </div>

          <div className="flex items-center justify-between gap-space-200 pt-space-200">
            <dt className="text-preset-5 text-red">Due Soon</dt>
            <dd className="text-preset-5-bold text-red whitespace-nowrap">
              {summary.dueSoonCount} ({summary.formattedDueSoonTotal})
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
