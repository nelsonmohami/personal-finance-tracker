import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { TransactionAvatar } from "@/shared/presentation/components/ui/transaction-avatar";
import type { OverviewTransactionItemDto } from "@/features/overview/application";

export interface TransactionsWidgetProps {
  readonly transactions: readonly OverviewTransactionItemDto[];
}

export function TransactionsWidget({ transactions }: TransactionsWidgetProps) {
  return (
    <section
      aria-labelledby="overview-transactions-heading"
      className="flex flex-col gap-space-400 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      <div className="flex items-center justify-between gap-space-200">
        <h2
          id="overview-transactions-heading"
          className="text-preset-2 text-grey-900"
        >
          Transactions
        </h2>
        <Link
          href="/transactions"
          className="inline-flex items-center gap-space-150 text-preset-4 text-grey-500 transition-colors hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:rounded"
        >
          <span>View All</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {transactions.length === 0 ? (
        <p className="text-preset-4 text-grey-500">
          No transactions recorded yet.
        </p>
      ) : (
        <ul className="divide-y divide-grey-100">
          {transactions.map((tx) => (
            <li
              key={tx.id}
              className="flex items-center justify-between gap-space-200 py-space-250 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 items-center gap-space-200">
                <TransactionAvatar src={tx.avatar} name={tx.name} />
                <span className="truncate text-preset-4-bold text-grey-900">
                  {tx.name}
                </span>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-space-100 tabular-nums">
                <span
                  className={
                    tx.isCredit
                      ? "text-preset-4-bold text-green"
                      : "text-preset-4-bold text-grey-900"
                  }
                >
                  {tx.formattedAmount}
                </span>
                <span className="text-preset-5 text-grey-500">
                  {tx.formattedDate}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
