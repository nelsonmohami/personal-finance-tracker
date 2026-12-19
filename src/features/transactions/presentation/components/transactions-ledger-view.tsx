import type { TransactionListDto } from "@/features/transactions/application";
import { TransactionsFilterBar } from "./transactions-filter-bar";
import { TransactionsPagination } from "./transactions-pagination";
import { TransactionsTable } from "./transactions-table";

export interface TransactionsLedgerViewProps {
  readonly data: TransactionListDto;
}

export function TransactionsLedgerView({ data }: TransactionsLedgerViewProps) {
  return (
    <section
      aria-label="Transactions ledger"
      className="flex flex-col gap-space-300 rounded-xl bg-white p-space-200 md:p-space-300 lg:p-space-400"
    >
      <TransactionsFilterBar
        search={data.appliedFilters.search}
        category={data.appliedFilters.category}
        sort={data.appliedFilters.sort}
      />

      <TransactionsTable
        items={data.items}
        activeSearch={data.appliedFilters.search}
        activeCategory={data.appliedFilters.category}
      />

      <TransactionsPagination
        pagination={data.pagination}
        search={data.appliedFilters.search}
        category={data.appliedFilters.category}
        sort={data.appliedFilters.sort}
      />
    </section>
  );
}
