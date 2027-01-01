"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Search,
  X,
} from "lucide-react";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import { Button } from "@/shared/presentation/components/ui/button";
import { Input } from "@/shared/presentation/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/presentation/components/ui/select";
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
  RecurringBillSort,
  type RecurringBillSortValue,
} from "@/features/recurring-bills/domain";
import type { RecurringBillDto } from "@/features/recurring-bills/application";
import { buildRecurringBillsHref } from "../schemas/recurring-bills-query.schema";

export interface BillsTableProps {
  readonly bills: readonly RecurringBillDto[];
  readonly search: string;
  readonly sort: RecurringBillSortValue;
  readonly month?: string;
  readonly totalBillsCount: number;
}

const SORT_OPTIONS = RecurringBillSort.options();

function BillStatusIcon({ status }: { status: RecurringBillDto["status"] }) {
  if (status === "paid") {
    return (
      <CheckCircle2
        className="size-4 shrink-0 text-green"
        aria-label="Paid"
      />
    );
  }
  if (status === "due-soon") {
    return (
      <AlertCircle
        className="size-4 shrink-0 text-red"
        aria-label="Due soon"
      />
    );
  }
  return null;
}

export function BillsTable({
  bills,
  search,
  sort,
  month,
  totalBillsCount,
}: BillsTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const progress = useNavigationProgress();
  const [searchDraft, setSearchDraft] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSortActive = sort !== RecurringBillSort.DEFAULT_VALUE;
  const activeSortLabel =
    SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "Latest";
  const hasActiveSearch = search.trim().length > 0;

  if (syncedSearch !== search) {
    setSyncedSearch(search);
    setSearchDraft(search);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const navigateWith = (next: {
    search?: string;
    sort?: RecurringBillSortValue;
  }) => {
    const href = buildRecurringBillsHref(pathname, {
      search: next.search ?? searchDraft,
      sort: next.sort ?? sort,
      month,
    });
    const currentHref = `${window.location.pathname}${window.location.search}`;
    if (href !== currentHref) {
      progress.start();
      router.replace(href, { scroll: false });
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchDraft(value);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      navigateWith({ search: value });
    }, 250);
  };

  const handleSearchClear = () => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    setSearchDraft("");
    navigateWith({ search: "" });
  };

  const handleSortChange = (nextSort: string) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    navigateWith({ sort: nextSort as RecurringBillSortValue });
  };

  return (
    <section
      aria-label="Recurring bills list"
      className="flex min-w-0 flex-1 flex-col gap-space-300 rounded-xl bg-white p-space-200 md:p-space-300 lg:p-space-400"
    >
      {/* Search & Sort Controls */}
      <div className="flex items-center justify-between gap-space-150 md:gap-space-200 lg:gap-space-300">
        <div className="relative min-w-0 flex-1 md:max-w-[340px] lg:max-w-[380px]">
          <label htmlFor="recurring-bills-search" className="sr-only">
            Search bills
          </label>
          <Input
            id="recurring-bills-search"
            type="text"
            inputMode="search"
            value={searchDraft}
            onChange={(event) => handleSearchChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                if (debounceRef.current) {
                  clearTimeout(debounceRef.current);
                }
                navigateWith({ search: searchDraft });
              }
            }}
            placeholder="Search bills"
            className="pl-space-200 pr-10"
          />
          <div className="pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center">
            {searchDraft.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={handleSearchClear}
                aria-label="Clear search"
                className="pointer-events-auto text-grey-500 hover:bg-beige-100 hover:text-grey-900 focus-visible:ring-2 focus-visible:ring-grey-900"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Search className="size-4 text-grey-900" aria-hidden="true" />
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-space-100">
          <span
            id="recurring-bills-sort-label"
            className="hidden text-preset-4 text-grey-500 whitespace-nowrap md:inline"
          >
            Sort by
          </span>
          <Select value={sort} onValueChange={handleSortChange}>
            <SelectTrigger
              aria-label={
                isSortActive
                  ? `Sort recurring bills (active: ${activeSortLabel})`
                  : "Sort recurring bills"
              }
              data-active={isSortActive ? "true" : "false"}
              className={cn(
                "relative size-[45px] justify-center gap-0 px-0 [&>svg]:max-md:hidden md:h-[45px] md:w-auto md:min-w-[114px] md:justify-between md:gap-space-200 md:px-space-250",
                isSortActive &&
                  "max-md:border-grey-900 max-md:bg-grey-900 max-md:text-white",
              )}
            >
              <span className="inline-flex items-center justify-center md:hidden">
                <ArrowUpDown className="size-4" aria-hidden="true" />
                {isSortActive && (
                  <span
                    className="absolute right-1.5 top-1.5 size-2 rounded-full bg-green"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="hidden md:inline">
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent align="end">
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Empty State */}
      {bills.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-space-200 rounded-lg border border-grey-100 bg-beige-100/50 px-space-300 py-space-500 text-center">
          <p className="text-preset-3 text-grey-900">
            {totalBillsCount === 0
              ? "No recurring bills yet"
              : "No matching bills"}
          </p>
          <p className="max-w-md text-preset-4 text-grey-500">
            {hasActiveSearch
              ? "No recurring bills match your search query. Try adjusting or clearing your search."
              : "Recurring monthly bills will appear here automatically once recurring transactions exist."}
          </p>
          {hasActiveSearch && (
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-lg border-beige-500 bg-white px-space-250 text-preset-4-bold text-grey-900 hover:bg-grey-900 hover:text-white focus-visible:ring-2 focus-visible:ring-grey-900"
            >
              <Link href={buildRecurringBillsHref(pathname, { sort })}>
                Clear search
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop & Tablet Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="border-grey-100 hover:bg-transparent">
                  <TableHead className="h-auto py-space-150 pl-0 pr-space-200 text-preset-5 font-normal text-grey-500">
                    Bill Title
                  </TableHead>
                  <TableHead className="h-auto px-space-200 py-space-150 text-preset-5 font-normal text-grey-500">
                    Due Date
                  </TableHead>
                  <TableHead className="h-auto py-space-150 pl-space-200 pr-0 text-right text-preset-5 font-normal text-grey-500">
                    Amount
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bills.map((bill) => (
                  <TableRow
                    key={bill.id}
                    className="border-grey-100 hover:bg-beige-100/40"
                  >
                    <TableCell className="py-space-250 pl-0 pr-space-200">
                      <div className="flex items-center gap-space-200">
                        <TransactionAvatar
                          src={bill.avatar}
                          name={bill.name}
                          size="sm"
                        />
                        <span className="text-preset-4-bold text-grey-900">
                          {bill.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-space-200 py-space-250">
                      <div className="inline-flex items-center gap-space-100">
                        <span
                          className={cn(
                            "text-preset-5",
                            bill.status === "paid"
                              ? "text-green"
                              : "text-grey-500",
                          )}
                        >
                          {bill.dueDateLabel}
                        </span>
                        <BillStatusIcon status={bill.status} />
                      </div>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "py-space-250 pl-space-200 pr-0 text-right text-preset-4-bold",
                        bill.status === "due-soon"
                          ? "text-red"
                          : "text-grey-900",
                      )}
                    >
                      {bill.formattedAmount}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Compact List */}
          <ul className="divide-y divide-grey-100 md:hidden">
            {bills.map((bill) => (
              <li
                key={bill.id}
                className="flex flex-col gap-space-100 py-space-250 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-space-200">
                  <TransactionAvatar
                    src={bill.avatar}
                    name={bill.name}
                    size="sm"
                  />
                  <span className="truncate text-preset-4-bold text-grey-900">
                    {bill.name}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-space-150">
                  <div className="inline-flex items-center gap-space-100">
                    <span
                      className={cn(
                        "text-preset-5",
                        bill.status === "paid"
                          ? "text-green"
                          : "text-grey-500",
                      )}
                    >
                      {bill.dueDateLabel}
                    </span>
                    <BillStatusIcon status={bill.status} />
                  </div>
                  <span
                    className={cn(
                      "text-preset-4-bold whitespace-nowrap",
                      bill.status === "due-soon" ? "text-red" : "text-grey-900",
                    )}
                  >
                    {bill.formattedAmount}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
