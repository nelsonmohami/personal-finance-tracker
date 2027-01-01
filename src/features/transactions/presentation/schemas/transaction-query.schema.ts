import { z } from "zod";
import {
  FinancialMonth,
  TRANSACTION_CATEGORIES,
  type TransactionCategoryValue,
} from "@/shared/domain";
import {
  TRANSACTION_SORT_VALUES,
  TransactionSort,
  type TransactionSortValue,
} from "@/features/transactions/domain";
import {
  ALL_TRANSACTIONS_CATEGORY,
  type TransactionCategoryFilter,
} from "@/features/transactions/application";

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface ParsedTransactionQuery {
  readonly search: string;
  readonly category: TransactionCategoryFilter;
  readonly sort: TransactionSortValue;
  readonly page: number;
  readonly month?: string;
}

const VALID_CATEGORIES = new Set<string>(TRANSACTION_CATEGORIES);
const VALID_SORTS = new Set<string>(TRANSACTION_SORT_VALUES);

function pickFirst(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

const transactionQuerySchema = z.object({
  search: z
    .string()
    .optional()
    .transform((value) => (value ?? "").trim()),
  category: z
    .string()
    .optional()
    .transform((value): TransactionCategoryFilter => {
      const trimmed = (value ?? "").trim();
      if (VALID_CATEGORIES.has(trimmed)) {
        return trimmed as TransactionCategoryValue;
      }
      return ALL_TRANSACTIONS_CATEGORY;
    }),
  sort: z
    .string()
    .optional()
    .transform((value): TransactionSortValue => {
      const normalized = (value ?? "").trim().toLowerCase();
      if (VALID_SORTS.has(normalized)) {
        return normalized as TransactionSortValue;
      }
      return TransactionSort.DEFAULT_VALUE;
    }),
  page: z
    .string()
    .optional()
    .transform((value): number => {
      if (!value) {
        return 1;
      }
      const parsed = Number.parseInt(value, 10);
      return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
    }),
  month: z
    .string()
    .optional()
    .transform((value): string | undefined => {
      const trimmed = (value ?? "").trim();
      if (trimmed.toLowerCase() === "all") {
        return "all";
      }
      if (FinancialMonth.isValidKey(trimmed)) {
        return trimmed;
      }
      return undefined;
    }),
});

export function parseTransactionSearchParams(
  raw: RawSearchParams,
): ParsedTransactionQuery {
  return transactionQuerySchema.parse({
    search: pickFirst(raw.search),
    category: pickFirst(raw.category),
    sort: pickFirst(raw.sort),
    page: pickFirst(raw.page),
    month: pickFirst(raw.month),
  });
}

export function buildTransactionsHref(
  pathname: string,
  params: {
    readonly search?: string;
    readonly category?: TransactionCategoryFilter;
    readonly sort?: TransactionSortValue;
    readonly page?: number;
    readonly month?: string;
  },
): string {
  const query = new URLSearchParams();
  const trimmedSearch = params.search?.trim() ?? "";

  if (trimmedSearch.length > 0) {
    query.set("search", trimmedSearch);
  }
  if (params.category && params.category !== ALL_TRANSACTIONS_CATEGORY) {
    query.set("category", params.category);
  }
  if (params.sort && params.sort !== TransactionSort.DEFAULT_VALUE) {
    query.set("sort", params.sort);
  }
  if (params.month && params.month.trim().length > 0) {
    query.set("month", params.month.trim());
  }
  if (params.page && params.page > 1) {
    query.set("page", String(params.page));
  }

  const serialized = query.toString();
  return serialized.length > 0 ? `${pathname}?${serialized}` : pathname;
}
