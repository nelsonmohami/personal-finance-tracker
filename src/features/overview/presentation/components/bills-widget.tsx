import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { OverviewRecurringBillsDto } from "@/features/overview/application";

export interface BillsWidgetProps {
  readonly recurringBills: OverviewRecurringBillsDto;
}

export function BillsWidget({ recurringBills }: BillsWidgetProps) {
  const rows = [
    {
      label: "Paid Bills",
      amount: recurringBills.formattedPaidTotal,
      borderColor: "border-l-green",
    },
    {
      label: "Total Upcoming",
      amount: recurringBills.formattedUpcomingTotal,
      borderColor: "border-l-yellow",
    },
    {
      label: "Due Soon",
      amount: recurringBills.formattedDueSoonTotal,
      borderColor: "border-l-cyan",
    },
  ] as const;

  return (
    <section
      aria-labelledby="overview-bills-heading"
      className="flex flex-col gap-space-400 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      <div className="flex items-center justify-between gap-space-200">
        <h2
          id="overview-bills-heading"
          className="text-preset-2 text-grey-900"
        >
          Recurring Bills
        </h2>
        <Link
          href="/recurring-bills"
          className="inline-flex items-center gap-space-150 text-preset-4 text-grey-500 transition-colors hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:rounded"
        >
          <span>See Details</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <ul className="flex flex-col gap-space-150">
        {rows.map((row) => (
          <li
            key={row.label}
            className={`flex items-center justify-between gap-space-200 rounded-lg border-l-4 ${row.borderColor} bg-beige-100 px-space-200 py-space-250`}
          >
            <span className="text-preset-4 text-grey-500">{row.label}</span>
            <span className="text-preset-4-bold text-grey-900 tabular-nums">
              {row.amount}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
