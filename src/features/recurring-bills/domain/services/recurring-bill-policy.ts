import {
  DEFAULT_FINANCIAL_MONTH_START_DAY,
  FinancialMonth,
  Money,
  TransactionCategory,
  ValidationError,
  assertValidFinancialMonthStartDay,
} from "@/shared/domain";
import { RecurringBill } from "../entities/recurring-bill";
import { BillStatus } from "../value-objects/bill-status";

export interface RecurringTransactionInput {
  readonly id: string;
  readonly avatar: string;
  readonly name: string;
  readonly category: TransactionCategory;
  readonly date: Date;
  readonly amount: Money;
  readonly recurring: boolean;
  readonly createdAt: Date;
}

function isNewerOccurrence(
  candidate: RecurringTransactionInput,
  current: RecurringTransactionInput,
): boolean {
  const dateDiff = candidate.date.getTime() - current.date.getTime();
  if (dateDiff !== 0) {
    return dateDiff > 0;
  }

  const createdDiff =
    candidate.createdAt.getTime() - current.createdAt.getTime();
  if (createdDiff !== 0) {
    return createdDiff > 0;
  }

  return candidate.id.localeCompare(current.id) < 0;
}

function cycleDayOffset(day: number, startDay: number): number {
  if (startDay <= 1) {
    return day;
  }
  return day >= startDay ? day - startDay : 31 - startDay + day;
}

export const RecurringBillStatusPolicy = Object.freeze({
  DUE_SOON_WINDOW_DAYS: 5,

  classifyDueDay(
    dueDay: number,
    referenceDay: number,
    startDay: number = DEFAULT_FINANCIAL_MONTH_START_DAY,
  ): BillStatus {
    if (!Number.isSafeInteger(dueDay) || dueDay < 1 || dueDay > 31) {
      throw new ValidationError(
        `Invalid dueDay: ${String(dueDay)}. Expected an integer between 1 and 31.`,
        { dueDay: "Due day must be between 1 and 31." },
      );
    }

    if (
      !Number.isSafeInteger(referenceDay) ||
      referenceDay < 1 ||
      referenceDay > 31
    ) {
      throw new ValidationError(
        `Invalid referenceDay: ${String(referenceDay)}. Expected an integer between 1 and 31.`,
        { referenceDay: "Reference day must be between 1 and 31." },
      );
    }

    const validStartDay = assertValidFinancialMonthStartDay(startDay);
    const duePos = cycleDayOffset(dueDay, validStartDay);
    const refPos = cycleDayOffset(referenceDay, validStartDay);

    if (duePos <= refPos) {
      return BillStatus.paid();
    }

    if (duePos <= refPos + RecurringBillStatusPolicy.DUE_SOON_WINDOW_DAYS) {
      return BillStatus.dueSoon();
    }

    return BillStatus.upcoming();
  },

  evaluate(
    transactions: readonly RecurringTransactionInput[],
    referenceDate: Date,
    startDay: number = DEFAULT_FINANCIAL_MONTH_START_DAY,
  ): readonly RecurringBill[] {
    if (
      !(referenceDate instanceof Date) ||
      Number.isNaN(referenceDate.getTime())
    ) {
      throw new ValidationError("Invalid referenceDate supplied to policy.", {
        referenceDate: "Must be a valid Date.",
      });
    }

    const validStartDay = assertValidFinancialMonthStartDay(startDay);
    const latestByVendor = new Map<string, RecurringTransactionInput>();

    for (const tx of transactions) {
      if (!tx.recurring) {
        continue;
      }

      const vendorKey = tx.name.trim().toLowerCase();
      if (vendorKey.length === 0) {
        continue;
      }

      const existing = latestByVendor.get(vendorKey);
      if (!existing || isNewerOccurrence(tx, existing)) {
        latestByVendor.set(vendorKey, tx);
      }
    }

    const referenceDay = referenceDate.getUTCDate();
    const bills: RecurringBill[] = [];

    for (const latest of latestByVendor.values()) {
      const dueDay = latest.date.getUTCDate();
      const status = RecurringBillStatusPolicy.classifyDueDay(
        dueDay,
        referenceDay,
        validStartDay,
      );

      bills.push(
        RecurringBill.create({
          id: latest.id,
          name: latest.name,
          avatar: latest.avatar,
          category: latest.category,
          amount: latest.amount.abs(),
          dueDay,
          status,
          latestTransactionDate: latest.date,
        }),
      );
    }

    return Object.freeze(bills);
  },

  evaluateHistoricalPeriod(
    transactions: readonly RecurringTransactionInput[],
    period: FinancialMonth,
  ): readonly RecurringBill[] {
    const latestByVendor = new Map<string, RecurringTransactionInput>();

    for (const tx of transactions) {
      if (!tx.recurring || !period.contains(tx.date)) {
        continue;
      }

      const vendorKey = tx.name.trim().toLowerCase();
      if (vendorKey.length === 0) {
        continue;
      }

      const existing = latestByVendor.get(vendorKey);
      if (!existing || isNewerOccurrence(tx, existing)) {
        latestByVendor.set(vendorKey, tx);
      }
    }

    const bills: RecurringBill[] = [];
    for (const latest of latestByVendor.values()) {
      bills.push(
        RecurringBill.create({
          id: latest.id,
          name: latest.name,
          avatar: latest.avatar,
          category: latest.category,
          amount: latest.amount.abs(),
          dueDay: latest.date.getUTCDate(),
          status: BillStatus.paid(),
          latestTransactionDate: latest.date,
        }),
      );
    }

    return Object.freeze(bills);
  },
});
