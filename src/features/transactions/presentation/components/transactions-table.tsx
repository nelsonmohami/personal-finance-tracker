"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/presentation/components/ui/table";
import { TransactionAvatar } from "@/shared/presentation/components/ui/transaction-avatar";
import { cn } from "@/shared/presentation/lib/utils";
import {
  ALL_TRANSACTIONS_CATEGORY,
  type TransactionCategoryFilter,
  type TransactionDto,
} from "@/features/transactions/application";

export interface TransactionsTableProps {
  readonly items: readonly TransactionDto[];
  readonly activeSearch: string;
  readonly activeCategory: TransactionCategoryFilter;
}

export function TransactionsTable({
  items,
  activeSearch,
  activeCategory,
}: TransactionsTableProps) {
  const pathname = usePathname();
  const hasActiveFilters =
    activeSearch.trim().length > 0 ||
    activeCategory !== ALL_TRANSACTIONS_CATEGORY;

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-space-200 rounded-lg border border-grey-100 bg-beige-100/50 px-space-300 py-space-500 text-center">
        <p className="text-preset-3 text-grey-900">No matching transactions</p>
        <p className="max-w-md text-preset-4 text-grey-500">
          {hasActiveFilters
            ? "No transactions match your current search or category filters. Try adjusting or clearing them."
            : "Your transaction history is currently empty."}
        </p>
        {hasActiveFilters && (
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-lg border-beige-500 bg-white px-space-250 text-preset-4-bold text-grey-900 hover:bg-grey-900 hover:text-white focus-visible:ring-2 focus-visible:ring-grey-900"
          >
            <Link href={pathname}>Clear filters</Link>
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Desktop & Tablet Table (shadcn Table) */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="border-grey-100 hover:bg-transparent">
              <TableHead className="h-auto py-space-150 pl-0 pr-space-200 text-preset-5 font-normal text-grey-500">
                Recipient / Sender
              </TableHead>
              <TableHead className="h-auto px-space-200 py-space-150 text-preset-5 font-normal text-grey-500">
                Category
              </TableHead>
              <TableHead className="h-auto px-space-200 py-space-150 text-preset-5 font-normal text-grey-500">
                Transaction Date
              </TableHead>
              <TableHead className="h-auto py-space-150 pl-space-200 pr-0 text-right text-preset-5 font-normal text-grey-500">
                Amount
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((tx) => (
              <TableRow
                key={tx.id}
                className="border-grey-100 hover:bg-beige-100/40"
              >
                <TableCell className="py-space-200 pl-0 pr-space-200">
                  <div className="flex items-center gap-space-200">
                    <TransactionAvatar src={tx.avatar} name={tx.name} size="md" />
                    <span className="text-preset-4-bold text-grey-900">
                      {tx.name}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-space-200 py-space-200 text-preset-5 text-grey-500">
                  {tx.category}
                </TableCell>
                <TableCell className="px-space-200 py-space-200 text-preset-5 text-grey-500">
                  {tx.formattedDate}
                </TableCell>
                <TableCell
                  className={cn(
                    "py-space-200 pl-space-200 pr-0 text-right text-preset-4-bold",
                    tx.isCredit ? "text-green" : "text-grey-900",
                  )}
                >
                  {tx.formattedAmount}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Compact List */}
      <ul className="divide-y divide-grey-100 md:hidden">
        {items.map((tx) => (
          <li
            key={tx.id}
            className="flex items-center justify-between gap-space-150 py-space-200 first:pt-0 last:pb-0"
          >
            <div className="flex min-w-0 items-center gap-space-150">
              <TransactionAvatar src={tx.avatar} name={tx.name} size="sm" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-preset-4-bold text-grey-900">
                  {tx.name}
                </span>
                <span className="text-preset-5 text-grey-500">
                  {tx.category}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span
                className={cn(
                  "text-preset-4-bold whitespace-nowrap",
                  tx.isCredit ? "text-green" : "text-grey-900",
                )}
              >
                {tx.formattedAmount}
              </span>
              <span className="text-preset-5 text-grey-500 whitespace-nowrap">
                {tx.formattedDate}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
