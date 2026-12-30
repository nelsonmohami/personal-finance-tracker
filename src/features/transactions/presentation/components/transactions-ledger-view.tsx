"use client";

import { useState } from "react";
import { Currency } from "@/shared/domain";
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
        <TransactionsFilterBar
          search={data.appliedFilters.search}
          category={data.appliedFilters.category}
          sort={data.appliedFilters.sort}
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
