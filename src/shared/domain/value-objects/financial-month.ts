import { ValidationError } from "../errors/validation.error";

export const MIN_FINANCIAL_MONTH_START_DAY = 1;
export const MAX_FINANCIAL_MONTH_START_DAY = 28;
export const DEFAULT_FINANCIAL_MONTH_START_DAY = 1;

const MONTH_KEY_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;

const LONG_MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const SHORT_MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const DAY_MONTH_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const DAY_MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function assertValidFinancialMonthStartDay(startDay: number): number {
  if (
    !Number.isSafeInteger(startDay) ||
    startDay < MIN_FINANCIAL_MONTH_START_DAY ||
    startDay > MAX_FINANCIAL_MONTH_START_DAY
  ) {
    throw new ValidationError(
      `Invalid financial month start day: ${String(startDay)}. Must be an integer between ${MIN_FINANCIAL_MONTH_START_DAY} and ${MAX_FINANCIAL_MONTH_START_DAY}.`,
      {
        financialMonthStartDay: `Must be between ${MIN_FINANCIAL_MONTH_START_DAY} and ${MAX_FINANCIAL_MONTH_START_DAY}.`,
      },
      {
        received: startDay,
        min: MIN_FINANCIAL_MONTH_START_DAY,
        max: MAX_FINANCIAL_MONTH_START_DAY,
      },
    );
  }
  return startDay;
}

function assertValidDate(date: Date, field: string): void {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new ValidationError(`Invalid ${field}: expected a valid Date.`, {
      [field]: "Must be a valid date.",
    });
  }
}

function formatMonthKey(year: number, month: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

function shiftYearMonth(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  const zeroBased = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(zeroBased / 12);
  const nextMonth = ((zeroBased % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

export interface FinancialMonthNavigation {
  readonly activeMonthKey: string;
  readonly activeMonthLabel: string;
  readonly previousMonthKey: string;
  readonly nextMonthKey: string | null;
  readonly currentMonthKey: string;
  readonly isCurrentMonth: boolean;
}

export interface ResolvedFinancialMonth {
  readonly selected: FinancialMonth;
  readonly current: FinancialMonth;
  readonly navigation: FinancialMonthNavigation;
}

export class FinancialMonth {
  readonly year: number;
  readonly month: number; // 1..12
  readonly startDay: number; // 1..28
  readonly key: string; // YYYY-MM

  private readonly _startDate: Date;
  private readonly _endDateExclusive: Date;

  private constructor(year: number, month: number, startDay: number) {
    if (!Number.isSafeInteger(year) || year < 1970 || year > 9999) {
      throw new ValidationError(
        `Invalid financial month year: ${String(year)}.`,
        { month: "Invalid month key." },
      );
    }
    if (!Number.isSafeInteger(month) || month < 1 || month > 12) {
      throw new ValidationError(
        `Invalid financial month number: ${String(month)}.`,
        { month: "Invalid month key." },
      );
    }

    const validStartDay = assertValidFinancialMonthStartDay(startDay);

    this.year = year;
    this.month = month;
    this.startDay = validStartDay;
    this.key = formatMonthKey(year, month);

    if (validStartDay === 1) {
      const next = shiftYearMonth(year, month, 1);
      this._startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
      this._endDateExclusive = new Date(
        Date.UTC(next.year, next.month - 1, 1, 0, 0, 0, 0),
      );
    } else {
      const prev = shiftYearMonth(year, month, -1);
      this._startDate = new Date(
        Date.UTC(prev.year, prev.month - 1, validStartDay, 0, 0, 0, 0),
      );
      this._endDateExclusive = new Date(
        Date.UTC(year, month - 1, validStartDay, 0, 0, 0, 0),
      );
    }

    Object.freeze(this);
  }

  static fromKey(
    key: string,
    startDay: number = DEFAULT_FINANCIAL_MONTH_START_DAY,
  ): FinancialMonth {
    const trimmed = typeof key === "string" ? key.trim() : "";
    const match = MONTH_KEY_REGEX.exec(trimmed);
    if (!match) {
      throw new ValidationError(
        `Invalid financial month key: "${key}". Expected YYYY-MM.`,
        { month: "Month must be in YYYY-MM format." },
        { received: key },
      );
    }
    const year = Number.parseInt(match[1], 10);
    const month = Number.parseInt(match[2], 10);
    return new FinancialMonth(year, month, startDay);
  }

  static fromDate(
    date: Date,
    startDay: number = DEFAULT_FINANCIAL_MONTH_START_DAY,
  ): FinancialMonth {
    assertValidDate(date, "date");
    const validStartDay = assertValidFinancialMonthStartDay(startDay);

    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();

    if (validStartDay === 1 || day < validStartDay) {
      return new FinancialMonth(year, month, validStartDay);
    }

    const next = shiftYearMonth(year, month, 1);
    return new FinancialMonth(next.year, next.month, validStartDay);
  }

  static isValidKey(key: string): boolean {
    return typeof key === "string" && MONTH_KEY_REGEX.test(key.trim());
  }

  static resolve(
    requestedKey: string | null | undefined,
    startDay: number,
    now: Date,
  ): ResolvedFinancialMonth {
    const current = FinancialMonth.fromDate(now, startDay);
    let selected = current;

    if (requestedKey && FinancialMonth.isValidKey(requestedKey)) {
      const candidate = FinancialMonth.fromKey(requestedKey, startDay);
      if (!candidate.isAfter(current)) {
        selected = candidate;
      }
    }

    const isCurrentMonth = selected.equals(current);
    return {
      selected,
      current,
      navigation: {
        activeMonthKey: selected.key,
        activeMonthLabel: selected.label,
        previousMonthKey: selected.previous().key,
        nextMonthKey: isCurrentMonth ? null : selected.next().key,
        currentMonthKey: current.key,
        isCurrentMonth,
      },
    };
  }

  get startDate(): Date {
    return new Date(this._startDate.getTime());
  }

  get endDateExclusive(): Date {
    return new Date(this._endDateExclusive.getTime());
  }

  get endDateInclusive(): Date {
    return new Date(this._endDateExclusive.getTime() - 1);
  }

  get label(): string {
    if (this.startDay === 1) {
      return LONG_MONTH_YEAR_FORMATTER.format(this._startDate);
    }

    const endInclusive = this.endDateInclusive;
    if (this._startDate.getUTCFullYear() === endInclusive.getUTCFullYear()) {
      return `${DAY_MONTH_FORMATTER.format(this._startDate)} – ${DAY_MONTH_YEAR_FORMATTER.format(endInclusive)}`;
    }

    return `${DAY_MONTH_YEAR_FORMATTER.format(this._startDate)} – ${DAY_MONTH_YEAR_FORMATTER.format(endInclusive)}`;
  }

  get shortLabel(): string {
    if (this.startDay === 1) {
      return SHORT_MONTH_YEAR_FORMATTER.format(this._startDate);
    }

    const endInclusive = this.endDateInclusive;
    return `${DAY_MONTH_FORMATTER.format(this._startDate)} – ${DAY_MONTH_FORMATTER.format(endInclusive)}`;
  }

  contains(date: Date): boolean {
    assertValidDate(date, "date");
    const ts = date.getTime();
    return (
      ts >= this._startDate.getTime() && ts < this._endDateExclusive.getTime()
    );
  }

  previous(): FinancialMonth {
    const prev = shiftYearMonth(this.year, this.month, -1);
    return new FinancialMonth(prev.year, prev.month, this.startDay);
  }

  next(): FinancialMonth {
    const next = shiftYearMonth(this.year, this.month, 1);
    return new FinancialMonth(next.year, next.month, this.startDay);
  }

  isCurrent(now: Date): boolean {
    return this.contains(now);
  }

  isPast(now: Date): boolean {
    assertValidDate(now, "now");
    return this._endDateExclusive.getTime() <= now.getTime();
  }

  equals(other: FinancialMonth): boolean {
    return (
      this.year === other.year &&
      this.month === other.month &&
      this.startDay === other.startDay
    );
  }

  isBefore(other: FinancialMonth): boolean {
    return this._startDate.getTime() < other._startDate.getTime();
  }

  isAfter(other: FinancialMonth): boolean {
    return this._startDate.getTime() > other._startDate.getTime();
  }

  toString(): string {
    return this.key;
  }
}
