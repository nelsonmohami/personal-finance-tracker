import { ValidationError } from "@/shared/domain";

export const TRANSACTION_SORT_VALUES = [
  "latest",
  "oldest",
  "atoz",
  "ztoa",
  "highest",
  "lowest",
] as const;

export type TransactionSortValue = (typeof TRANSACTION_SORT_VALUES)[number];

export interface TransactionSortOption {
  readonly value: TransactionSortValue;
  readonly label: string;
}

const TRANSACTION_SORT_LABELS: Readonly<Record<TransactionSortValue, string>> =
  Object.freeze({
    latest: "Latest",
    oldest: "Oldest",
    atoz: "A to Z",
    ztoa: "Z to A",
    highest: "Highest",
    lowest: "Lowest",
  });

const SORT_SET: ReadonlySet<string> = new Set(TRANSACTION_SORT_VALUES);

export class TransactionSort {
  static readonly DEFAULT_VALUE: TransactionSortValue = "latest";

  readonly value: TransactionSortValue;
  readonly label: string;

  private static readonly INSTANCES: Readonly<
    Record<TransactionSortValue, TransactionSort>
  > = Object.freeze({
    latest: new TransactionSort("latest"),
    oldest: new TransactionSort("oldest"),
    atoz: new TransactionSort("atoz"),
    ztoa: new TransactionSort("ztoa"),
    highest: new TransactionSort("highest"),
    lowest: new TransactionSort("lowest"),
  });

  private static readonly ALL_OPTIONS: readonly TransactionSortOption[] =
    Object.freeze(
      TRANSACTION_SORT_VALUES.map((value) =>
        Object.freeze({
          value,
          label: TRANSACTION_SORT_LABELS[value],
        }),
      ),
    );

  private constructor(value: TransactionSortValue) {
    this.value = value;
    this.label = TRANSACTION_SORT_LABELS[value];
    Object.freeze(this);
  }

  static default(): TransactionSort {
    return TransactionSort.INSTANCES[TransactionSort.DEFAULT_VALUE];
  }

  static latest(): TransactionSort {
    return TransactionSort.INSTANCES.latest;
  }

  static from(value: string): TransactionSort {
    const normalized = value.trim().toLowerCase();
    if (!TransactionSort.isValid(normalized)) {
      throw new ValidationError(
        `Invalid transaction sort: "${value}". Supported sorts: ${TRANSACTION_SORT_VALUES.join(", ")}.`,
        { sort: `Unsupported sort option "${value}".` },
        { received: value, supportedSorts: TRANSACTION_SORT_VALUES },
      );
    }

    return TransactionSort.INSTANCES[normalized];
  }

  static isValid(value: string): value is TransactionSortValue {
    return SORT_SET.has(value);
  }

  static options(): readonly TransactionSortOption[] {
    return TransactionSort.ALL_OPTIONS;
  }

  equals(other: TransactionSort): boolean {
    return this.value === other.value;
  }

  toString(): TransactionSortValue {
    return this.value;
  }
}
