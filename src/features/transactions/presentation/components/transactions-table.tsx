"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/presentation/components/ui/dropdown-menu";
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
  readonly onEdit?: (transaction: TransactionDto) => void;
  readonly onDelete?: (transaction: TransactionDto) => void;
}

function TransactionRowActions({
  transaction,
  onEdit,
  onDelete,
}: {
  readonly transaction: TransactionDto;
  readonly onEdit: (transaction: TransactionDto) => void;
  readonly onDelete: (transaction: TransactionDto) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${transaction.name}`}
          className="inline-flex size-8 items-center justify-center rounded-md text-grey-500 transition-colors hover:bg-beige-100 hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900"
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-44 rounded-lg border-grey-100 bg-white p-space-100 shadow-lg"
      >
        <DropdownMenuItem
          onSelect={() => onEdit(transaction)}
          className="cursor-pointer rounded-md px-space-150 py-space-100 text-preset-4 text-grey-900 focus:bg-beige-100"
        >
          Edit Transaction
        </DropdownMenuItem>
        <DropdownMenuSeparator className="my-1 bg-grey-100" />
        <DropdownMenuItem
          onSelect={() => onDelete(transaction)}
          className="cursor-pointer rounded-md px-space-150 py-space-100 text-preset-4 text-red focus:bg-red/10 focus:text-red"
        >
          Delete Transaction
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TransactionsTable({
  items,
  activeSearch,
  activeCategory,
  onEdit,
  onDelete,
}: TransactionsTableProps) {
  const pathname = usePathname();
  const hasActiveFilters =
    activeSearch.trim().length > 0 ||
    activeCategory !== ALL_TRANSACTIONS_CATEGORY;
  const showActions = Boolean(onEdit && onDelete);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-space-200 rounded-lg border border-grey-100 bg-beige-100/50 px-space-300 py-space-500 text-center">
        <p className="text-preset-3 text-grey-900">
          {hasActiveFilters ? "No matching transactions" : "No transactions yet"}
        </p>
        <p className="max-w-md text-preset-4 text-grey-500">
          {hasActiveFilters
            ? "No transactions match your current search or category filters. Try adjusting or clearing them."
            : "Add your first income or expense transaction to start tracking your cash flow and budgets."}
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
              {showActions ? (
                <TableHead className="h-auto w-10 py-space-150 pl-space-100 pr-0 text-right text-preset-5 font-normal text-grey-500">
                  <span className="sr-only">Actions</span>
                </TableHead>
              ) : null}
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
                    "py-space-200 pl-space-200 pr-0 text-right text-preset-4-bold tabular-nums",
                    tx.isCredit ? "text-green" : "text-grey-900",
                  )}
                >
                  {tx.formattedAmount}
                </TableCell>
                {showActions && onEdit && onDelete ? (
                  <TableCell className="py-space-200 pl-space-100 pr-0 text-right">
                    <TransactionRowActions
                      transaction={tx}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  </TableCell>
                ) : null}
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
            <div className="flex shrink-0 items-center gap-space-100">
              <div className="flex flex-col items-end gap-0.5">
                <span
                  className={cn(
                    "text-preset-4-bold whitespace-nowrap tabular-nums",
                    tx.isCredit ? "text-green" : "text-grey-900",
                  )}
                >
                  {tx.formattedAmount}
                </span>
                <span className="text-preset-5 text-grey-500 whitespace-nowrap">
                  {tx.formattedDate}
                </span>
              </div>
              {showActions && onEdit && onDelete ? (
                <TransactionRowActions
                  transaction={tx}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
