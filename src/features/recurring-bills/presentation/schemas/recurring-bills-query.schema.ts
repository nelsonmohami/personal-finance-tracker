import { z } from "zod";
import { FinancialMonth } from "@/shared/domain";
import {
  RECURRING_BILL_SORT_VALUES,
  RecurringBillSort,
  type RecurringBillSortValue,
} from "@/features/recurring-bills/domain";

export type RawRecurringBillsSearchParams = Record<
  string,
  string | string[] | undefined
>;

export interface ParsedRecurringBillsQuery {
  readonly search: string;
  readonly sort: RecurringBillSortValue;
  readonly month?: string;
}

const VALID_SORTS = new Set<string>(RECURRING_BILL_SORT_VALUES);

function pickFirst(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

const recurringBillsQuerySchema = z.object({
  search: z
    .string()
    .optional()
    .transform((value) => (value ?? "").trim()),
  sort: z
    .string()
    .optional()
    .transform((value): RecurringBillSortValue => {
      const normalized = (value ?? "").trim().toLowerCase();
      if (VALID_SORTS.has(normalized)) {
        return normalized as RecurringBillSortValue;
      }
      return RecurringBillSort.DEFAULT_VALUE;
    }),
  month: z
    .string()
    .optional()
    .transform((value): string | undefined => {
      const trimmed = (value ?? "").trim();
      return FinancialMonth.isValidKey(trimmed) ? trimmed : undefined;
    }),
});

export function parseRecurringBillsSearchParams(
  raw: RawRecurringBillsSearchParams,
): ParsedRecurringBillsQuery {
  return recurringBillsQuerySchema.parse({
    search: pickFirst(raw.search),
    sort: pickFirst(raw.sort),
    month: pickFirst(raw.month),
  });
}

export function buildRecurringBillsHref(
  pathname: string,
  params: {
    readonly search?: string;
    readonly sort?: RecurringBillSortValue;
    readonly month?: string;
  },
): string {
  const query = new URLSearchParams();
  const trimmedSearch = params.search?.trim() ?? "";

  if (trimmedSearch.length > 0) {
    query.set("search", trimmedSearch);
  }
  if (params.sort && params.sort !== RecurringBillSort.DEFAULT_VALUE) {
    query.set("sort", params.sort);
  }
  if (params.month && params.month.trim().length > 0) {
    query.set("month", params.month.trim());
  }

  const serialized = query.toString();
  return serialized.length > 0 ? `${pathname}?${serialized}` : pathname;
}
