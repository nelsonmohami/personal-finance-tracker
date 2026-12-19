import { ValidationError } from "@/shared/domain";

export const RECURRING_BILL_SORT_VALUES = [
  "latest",
  "oldest",
  "atoz",
  "ztoa",
  "highest",
  "lowest",
] as const;

export type RecurringBillSortValue =
  (typeof RECURRING_BILL_SORT_VALUES)[number];

export interface RecurringBillSortOption {
  readonly value: RecurringBillSortValue;
  readonly label: string;
}

const SORT_LABELS: Readonly<Record<RecurringBillSortValue, string>> =
  Object.freeze({
    latest: "Latest",
    oldest: "Oldest",
    atoz: "A to Z",
    ztoa: "Z to A",
    highest: "Highest",
    lowest: "Lowest",
  });

const SORT_SET: ReadonlySet<string> = new Set(RECURRING_BILL_SORT_VALUES);

export class RecurringBillSort {
  static readonly DEFAULT_VALUE: RecurringBillSortValue = "latest";

  readonly value: RecurringBillSortValue;
  readonly label: string;

  private static readonly INSTANCES: Readonly<
    Record<RecurringBillSortValue, RecurringBillSort>
  > = Object.freeze({
    latest: new RecurringBillSort("latest"),
    oldest: new RecurringBillSort("oldest"),
    atoz: new RecurringBillSort("atoz"),
    ztoa: new RecurringBillSort("ztoa"),
    highest: new RecurringBillSort("highest"),
    lowest: new RecurringBillSort("lowest"),
  });

  private static readonly ALL_OPTIONS: readonly RecurringBillSortOption[] =
    Object.freeze(
      RECURRING_BILL_SORT_VALUES.map((value) =>
        Object.freeze({
          value,
          label: SORT_LABELS[value],
        }),
      ),
    );

  private constructor(value: RecurringBillSortValue) {
    this.value = value;
    this.label = SORT_LABELS[value];
    Object.freeze(this);
  }

  static default(): RecurringBillSort {
    return RecurringBillSort.INSTANCES[RecurringBillSort.DEFAULT_VALUE];
  }

  static from(value: string): RecurringBillSort {
    const normalized = value.trim().toLowerCase();
    if (!RecurringBillSort.isValid(normalized)) {
      throw new ValidationError(
        `Invalid recurring bill sort: "${value}". Supported sorts: ${RECURRING_BILL_SORT_VALUES.join(", ")}.`,
        { sort: `Unsupported sort option "${value}".` },
        { received: value, supportedSorts: RECURRING_BILL_SORT_VALUES },
      );
    }

    return RecurringBillSort.INSTANCES[normalized];
  }

  static isValid(value: string): value is RecurringBillSortValue {
    return SORT_SET.has(value);
  }

  static options(): readonly RecurringBillSortOption[] {
    return RecurringBillSort.ALL_OPTIONS;
  }

  equals(other: RecurringBillSort): boolean {
    return this.value === other.value;
  }

  toString(): RecurringBillSortValue {
    return this.value;
  }
}
