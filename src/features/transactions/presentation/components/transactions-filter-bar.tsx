"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpDown, Filter, Search, X } from "lucide-react";
import { TRANSACTION_CATEGORIES } from "@/shared/domain";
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
import { cn } from "@/shared/presentation/lib/utils";
import {
  TransactionSort,
  type TransactionSortValue,
} from "@/features/transactions/domain";
import {
  ALL_TRANSACTIONS_CATEGORY,
  type TransactionCategoryFilter,
} from "@/features/transactions/application";
import { buildTransactionsHref } from "../schemas/transaction-query.schema";

export interface TransactionsFilterBarProps {
  readonly search: string;
  readonly category: TransactionCategoryFilter;
  readonly sort: TransactionSortValue;
  readonly month?: string;
}

const SORT_OPTIONS = TransactionSort.options();
const CATEGORY_OPTIONS: readonly TransactionCategoryFilter[] = [
  ALL_TRANSACTIONS_CATEGORY,
  ...TRANSACTION_CATEGORIES,
];

export function TransactionsFilterBar({
  search,
  category,
  sort,
  month,
}: TransactionsFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const progress = useNavigationProgress();
  const [searchDraft, setSearchDraft] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSortActive = sort !== TransactionSort.DEFAULT_VALUE;
  const isCategoryActive = category !== ALL_TRANSACTIONS_CATEGORY;
  const activeSortLabel =
    SORT_OPTIONS.find((option) => option.value === sort)?.label ?? "Latest";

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
    category?: TransactionCategoryFilter;
    sort?: TransactionSortValue;
  }) => {
    const href = buildTransactionsHref(pathname, {
      search: next.search ?? searchDraft,
      category: next.category ?? category,
      sort: next.sort ?? sort,
      month,
      page: 1,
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
    navigateWith({ sort: nextSort as TransactionSortValue });
  };

  const handleCategoryChange = (nextCategory: string) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    navigateWith({ category: nextCategory as TransactionCategoryFilter });
  };

  return (
    <div className="flex items-center justify-between gap-space-150 md:gap-space-200 lg:gap-space-300">
      {/* Search input */}
      <div className="relative min-w-0 flex-1 md:max-w-[360px] lg:max-w-[420px]">
        <label htmlFor="transactions-search" className="sr-only">
          Search transactions
        </label>
        <Input
          id="transactions-search"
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
          placeholder="Search transaction"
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

      {/* Sort & Category Controls */}
      <div className="flex shrink-0 items-center gap-space-100 md:gap-space-200 lg:gap-space-300">
        {/* Sort */}
        <div className="flex items-center gap-space-100">
          <span
            id="transactions-sort-label"
            className="hidden text-preset-4 text-grey-500 whitespace-nowrap md:inline"
          >
            Sort by
          </span>
          <Select value={sort} onValueChange={handleSortChange}>
            <SelectTrigger
              aria-label={
                isSortActive
                  ? `Sort transactions (active: ${activeSortLabel})`
                  : "Sort transactions"
              }
              data-active={isSortActive ? "true" : "false"}
              className={cn(
                "relative size-[45px] justify-center gap-0 px-0 [&>svg]:max-md:hidden md:h-[45px] md:w-auto md:min-w-[104px] md:justify-between md:gap-space-150 md:px-space-200 lg:min-w-[114px] lg:gap-space-200 lg:px-space-250",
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

        {/* Category */}
        <div className="flex items-center gap-space-100">
          <span
            id="transactions-category-label"
            className="hidden text-preset-4 text-grey-500 whitespace-nowrap md:inline"
          >
            Category
          </span>
          <Select value={category} onValueChange={handleCategoryChange}>
            <SelectTrigger
              aria-label={
                isCategoryActive
                  ? `Filter by category (active: ${category})`
                  : "Filter by category"
              }
              data-active={isCategoryActive ? "true" : "false"}
              className={cn(
                "relative size-[45px] justify-center gap-0 px-0 [&>svg]:max-md:hidden md:h-[45px] md:w-auto md:min-w-[152px] md:justify-between md:gap-space-150 md:px-space-200 lg:min-w-[177px] lg:gap-space-200 lg:px-space-250",
                isCategoryActive &&
                  "max-md:border-grey-900 max-md:bg-grey-900 max-md:text-white",
              )}
            >
              <span className="inline-flex items-center justify-center md:hidden">
                <Filter className="size-4" aria-hidden="true" />
                {isCategoryActive && (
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
              {CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
