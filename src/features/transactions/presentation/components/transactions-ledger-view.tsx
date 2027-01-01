"use client";

import { useState } from "react";
import { Currency } from "@/shared/domain";
import { MonthSelector } from "@/shared/presentation/components/layout/month-selector";
import type {
  TransactionDto,
  TransactionListDto,
} from "@/features/transactions/application";
import { DeleteTransactionDialog } from "./delete-transaction-dialog";
import { TransactionFormDialog } from "./transaction-form-dialog";
import { TransactionsFilterBar } from "./transactions-filter-bar";
import { TransactionsPagination } from "./transactions-pagination";
import { TransactionsTable } from "./transactions-table";

export interface TransactionsLedgerViewProps {
  readonly data: TransactionListDto;
}

export function TransactionsLedgerView({ data }: TransactionsLedgerViewProps) {
  const [editingTransaction, setEditingTransaction] =
    useState<TransactionDto | null>(null);
  const [deletingTransaction, setDeletingTransaction] =
    useState<TransactionDto | null>(null);

  const currencySymbol = Currency.fromCode(data.currencyCode).symbol;

  return (
    <>
      <section
        aria-label="Transactions ledger"
        className="flex flex-col gap-space-300 rounded-xl bg-white p-space-200 md:p-space-300 lg:p-space-400"
      >
        {data.monthNavigation ? (
          <div className="flex flex-wrap items-center justify-between gap-space-150 border-b border-grey-100 pb-space-200">
            <MonthSelector
              activeMonthKey={data.monthNavigation.activeMonthKey}
              activeMonthLabel={data.monthNavigation.activeMonthLabel}
              previousMonthKey={data.monthNavigation.previousMonthKey}
              nextMonthKey={data.monthNavigation.nextMonthKey}
              currentMonthKey={data.monthNavigation.currentMonthKey}
              isCurrentMonth={data.monthNavigation.isCurrentMonth}
              allowAllTime
              isAllTime={data.monthNavigation.isAllTime}
            />
            <p className="text-preset-4 text-grey-500">
              {data.pagination.totalItems}{" "}
              {data.pagination.totalItems === 1 ? "transaction" : "transactions"}
            </p>
          </div>
        ) : null}

        <TransactionsFilterBar
          search={data.appliedFilters.search}
          category={data.appliedFilters.category}
          sort={data.appliedFilters.sort}
          month={data.appliedFilters.month}
        />

        <TransactionsTable
          items={data.items}
          activeSearch={data.appliedFilters.search}
          activeCategory={data.appliedFilters.category}
          onEdit={(tx) => setEditingTransaction(tx)}
          onDelete={(tx) => setDeletingTransaction(tx)}
        />

        <TransactionsPagination
          pagination={data.pagination}
          search={data.appliedFilters.search}
          category={data.appliedFilters.category}
          sort={data.appliedFilters.sort}
          month={data.appliedFilters.month}
        />
      </section>

      <TransactionFormDialog
        open={editingTransaction !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditingTransaction(null);
          }
        }}
        mode="edit"
        transaction={editingTransaction}
        currencySymbol={currencySymbol}
      />

      <DeleteTransactionDialog
        open={deletingTransaction !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingTransaction(null);
          }
        }}
        transaction={deletingTransaction}
      />
    </>
  );
}
