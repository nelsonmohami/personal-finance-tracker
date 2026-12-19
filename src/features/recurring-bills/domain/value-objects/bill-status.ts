import { ValidationError } from "@/shared/domain";

export const BILL_STATUS_VALUES = ["paid", "due-soon", "upcoming"] as const;

export type BillStatusValue = (typeof BILL_STATUS_VALUES)[number];

const BILL_STATUS_LABELS: Readonly<Record<BillStatusValue, string>> =
  Object.freeze({
    paid: "Paid",
    "due-soon": "Due Soon",
    upcoming: "Upcoming",
  });

const STATUS_SET: ReadonlySet<string> = new Set(BILL_STATUS_VALUES);

export class BillStatus {
  readonly value: BillStatusValue;
  readonly label: string;

  private static readonly INSTANCES: Readonly<
    Record<BillStatusValue, BillStatus>
  > = Object.freeze({
    paid: new BillStatus("paid"),
    "due-soon": new BillStatus("due-soon"),
    upcoming: new BillStatus("upcoming"),
  });

  private constructor(value: BillStatusValue) {
    this.value = value;
    this.label = BILL_STATUS_LABELS[value];
    Object.freeze(this);
  }

  static paid(): BillStatus {
    return BillStatus.INSTANCES.paid;
  }

  static dueSoon(): BillStatus {
    return BillStatus.INSTANCES["due-soon"];
  }

  static upcoming(): BillStatus {
    return BillStatus.INSTANCES.upcoming;
  }

  static from(value: string): BillStatus {
    const normalized = value.trim().toLowerCase();
    if (!BillStatus.isValid(normalized)) {
      throw new ValidationError(
        `Invalid bill status: "${value}". Supported statuses: ${BILL_STATUS_VALUES.join(", ")}.`,
        { status: `Unsupported bill status "${value}".` },
        { received: value, supportedStatuses: BILL_STATUS_VALUES },
      );
    }

    return BillStatus.INSTANCES[normalized];
  }

  static isValid(value: string): value is BillStatusValue {
    return STATUS_SET.has(value);
  }

  isPaid(): boolean {
    return this.value === "paid";
  }

  isDueSoon(): boolean {
    return this.value === "due-soon";
  }

  isUpcoming(): boolean {
    return this.value === "upcoming";
  }

  countsTowardUpcoming(): boolean {
    return this.value === "due-soon" || this.value === "upcoming";
  }

  equals(other: BillStatus): boolean {
    return this.value === other.value;
  }

  toString(): BillStatusValue {
    return this.value;
  }
}
