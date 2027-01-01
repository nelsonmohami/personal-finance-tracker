import type {
  ThemeColorHex,
  TransactionCategoryValue,
} from "@/shared/domain";

export interface StarterBalanceSeed {
  readonly currentCents: number;
  readonly incomeCents: number;
  readonly expensesCents: number;
}

export interface StarterBudgetSeed {
  readonly category: TransactionCategoryValue;
  readonly maximumCents: number;
  readonly theme: ThemeColorHex;
}

export interface StarterPotSeed {
  readonly name: string;
  readonly targetCents: number;
  readonly totalCents: number;
  readonly theme: ThemeColorHex;
}

export interface StarterTransactionSeed {
  readonly avatar: string;
  readonly name: string;
  readonly category: TransactionCategoryValue;
  readonly date: Date;
  readonly amountCents: number;
  readonly recurring: boolean;
}

export const STARTER_BALANCE: StarterBalanceSeed = Object.freeze({
  currentCents: 483600,
  incomeCents: 381425,
  expensesCents: 170050,
});

export const STARTER_BUDGETS: readonly StarterBudgetSeed[] = Object.freeze([
  Object.freeze({
    category: "Entertainment",
    maximumCents: 5000,
    theme: "#277c78",
  }),
  Object.freeze({
    category: "Bills",
    maximumCents: 75000,
    theme: "#82c9d7",
  }),
  Object.freeze({
    category: "Dining Out",
    maximumCents: 7500,
    theme: "#f2cdac",
  }),
  Object.freeze({
    category: "Personal Care",
    maximumCents: 10000,
    theme: "#626070",
  }),
]);

export const STARTER_POTS: readonly StarterPotSeed[] = Object.freeze([
  Object.freeze({
    name: "Savings",
    targetCents: 200000,
    totalCents: 15900,
    theme: "#277c78",
  }),
  Object.freeze({
    name: "Concert Ticket",
    targetCents: 15000,
    totalCents: 11000,
    theme: "#626070",
  }),
  Object.freeze({
    name: "Gift",
    targetCents: 15000,
    totalCents: 11000,
    theme: "#82c9d7",
  }),
  Object.freeze({
    name: "New Laptop",
    targetCents: 100000,
    totalCents: 1000,
    theme: "#f2cdac",
  }),
  Object.freeze({
    name: "Holiday",
    targetCents: 144000,
    totalCents: 53100,
    theme: "#826cb0",
  }),
]);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function daysInUtcMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function buildUtcDateInRelativeMonth(
  anchor: Date,
  monthOffset: number,
  dayOfMonth: number,
  hours: number,
  minutes: number,
  seconds = 0,
): Date {
  const baseMonthIndex =
    anchor.getUTCFullYear() * 12 + anchor.getUTCMonth() + monthOffset;
  const targetYear = Math.floor(baseMonthIndex / 12);
  const targetMonth = ((baseMonthIndex % 12) + 12) % 12;
  const maxDay = daysInUtcMonth(targetYear, targetMonth);
  const clampedDay = Math.max(1, Math.min(dayOfMonth, maxDay));
  const candidate = new Date(
    Date.UTC(targetYear, targetMonth, clampedDay, hours, minutes, seconds, 0),
  );
  // Never seed transactions in the future relative to anchor
  if (candidate.getTime() > anchor.getTime()) {
    return new Date(anchor.getTime() - 60_000);
  }
  return candidate;
}

function daysBefore(anchor: Date, days: number, hours: number, minutes: number): Date {
  const shifted = new Date(anchor.getTime() - days * MS_PER_DAY);
  const candidate = new Date(
    Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
      hours,
      minutes,
      0,
      0,
    ),
  );
  if (candidate.getTime() > anchor.getTime()) {
    return new Date(anchor.getTime() - 60_000);
  }
  return candidate;
}

/**
 * Generates a deterministic 3-month starter transaction dataset ending at `now`.
 * - Covers all 10 canonical categories.
 * - Latest transaction timestamp is `now` (zero future-dated transactions).
 * - Recurring bills span Paid, Due Soon (when room remains in the month), and Upcoming.
 */
export function buildStarterTransactions(
  now: Date,
): readonly StarterTransactionSeed[] {
  const anchor = new Date(now.getTime());
  const refDay = anchor.getUTCDate();

  // Compute paid recurring days <= refDay so month 0 entries are never in the future
  const paidDay1 = Math.max(1, Math.min(refDay, 2));
  const paidDay2 = Math.max(1, Math.min(refDay, 5));
  const paidDay3 = Math.max(1, Math.min(refDay, 11));
  const paidDay4 = Math.max(1, Math.min(refDay, 15));

  // Compute Due Soon (+2, +4 days) and Upcoming (+9, +10 days) recurring days placed in months -1 and -2
  const dueSoonDay1 = refDay <= 26 ? refDay + 2 : Math.max(1, (refDay + 2) % 28);
  const dueSoonDay2 = refDay <= 24 ? refDay + 4 : Math.max(1, (refDay + 4) % 28);
  const upcomingDay1 = refDay <= 19 ? refDay + 9 : Math.min(28, refDay + 6);
  const upcomingDay2 = refDay <= 19 ? refDay + 10 : Math.min(28, refDay + 7);

  const items: StarterTransactionSeed[] = [
    // Current month (monthOffset = 0, ending at `anchor`)
    {
      avatar: "/assets/images/avatars/emma-richardson.jpg",
      name: "Emma Richardson",
      category: "General",
      date: new Date(anchor.getTime()),
      amountCents: 7550,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/savory-bites-bistro.jpg",
      name: "Savory Bites Bistro",
      category: "Dining Out",
      date: daysBefore(anchor, 0, Math.max(0, anchor.getUTCHours() - 2), 45),
      amountCents: -5550,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/daniel-carter.jpg",
      name: "Daniel Carter",
      category: "General",
      date: daysBefore(anchor, 1, 9, 30),
      amountCents: -4230,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/sun-park.jpg",
      name: "Sun Park",
      category: "General",
      date: daysBefore(anchor, 2, 16, 12),
      amountCents: 12000,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/urban-services-hub.jpg",
      name: "Urban Services Hub",
      category: "General",
      date: daysBefore(anchor, 2, 8, 15),
      amountCents: -6500,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/pixel-playground.jpg",
      name: "Pixel Playground",
      category: "Entertainment",
      date: buildUtcDateInRelativeMonth(anchor, 0, paidDay4, 10, 0),
      amountCents: -1000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/green-basket-grocer.jpg",
      name: "Green Basket Grocer",
      category: "Groceries",
      date: daysBefore(anchor, 5, 17, 20),
      amountCents: -8420,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/swift-ride-share.jpg",
      name: "Swift Ride Share",
      category: "Transportation",
      date: daysBefore(anchor, 7, 19, 5),
      amountCents: -2450,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/elevate-education.jpg",
      name: "Elevate Education",
      category: "Education",
      date: buildUtcDateInRelativeMonth(anchor, 0, paidDay3, 9, 0),
      amountCents: -5000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/urban-thread-co.jpg",
      name: "Urban Thread Co.",
      category: "Shopping",
      date: daysBefore(anchor, 10, 13, 40),
      amountCents: -6800,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/serenity-spa-and-wellness.jpg",
      name: "Serenity Spa & Wellness",
      category: "Personal Care",
      date: buildUtcDateInRelativeMonth(anchor, 0, paidDay2, 15, 10),
      amountCents: -3000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/luna-cafe.jpg",
      name: "Luna Cafe",
      category: "Dining Out",
      date: daysBefore(anchor, 14, 12, 15),
      amountCents: -1850,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/spark-electric-solutions.jpg",
      name: "Spark Electric Solutions",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, 0, paidDay1, 8, 0),
      amountCents: -10000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/acme-payroll.jpg",
      name: "Acme Corp Payroll",
      category: "General",
      date: buildUtcDateInRelativeMonth(anchor, 0, 1, 7, 0),
      amountCents: 381425,
      recurring: false,
    },

    // Previous month (monthOffset = -1)
    {
      avatar: "/assets/images/avatars/aqua-flow-utilities.jpg",
      name: "Aqua Flow Utilities",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, -1, upcomingDay2, 8, 30),
      amountCents: -10000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/ecofuel-energy.jpg",
      name: "EcoFuel Energy",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, -1, upcomingDay1, 9, 15),
      amountCents: -3500,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/harbor-fresh-market.jpg",
      name: "Harbor Fresh Market",
      category: "Groceries",
      date: buildUtcDateInRelativeMonth(anchor, -1, 25, 16, 45),
      amountCents: -9240,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/bytewise.jpg",
      name: "ByteWise",
      category: "Lifestyle",
      date: buildUtcDateInRelativeMonth(anchor, -1, dueSoonDay2, 11, 0),
      amountCents: -4999,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/nimbus-data-storage.jpg",
      name: "Nimbus Data Storage",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, -1, dueSoonDay1, 10, 30),
      amountCents: -999,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/pixel-playground.jpg",
      name: "Pixel Playground",
      category: "Entertainment",
      date: buildUtcDateInRelativeMonth(anchor, -1, paidDay4, 10, 0),
      amountCents: -1000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/elevate-education.jpg",
      name: "Elevate Education",
      category: "Education",
      date: buildUtcDateInRelativeMonth(anchor, -1, paidDay3, 9, 0),
      amountCents: -5000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/serenity-spa-and-wellness.jpg",
      name: "Serenity Spa & Wellness",
      category: "Personal Care",
      date: buildUtcDateInRelativeMonth(anchor, -1, paidDay2, 15, 10),
      amountCents: -3000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/spark-electric-solutions.jpg",
      name: "Spark Electric Solutions",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, -1, paidDay1, 8, 0),
      amountCents: -10000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/acme-payroll.jpg",
      name: "Acme Corp Payroll",
      category: "General",
      date: buildUtcDateInRelativeMonth(anchor, -1, 1, 7, 0),
      amountCents: 381425,
      recurring: false,
    },

    // Two months ago (monthOffset = -2)
    {
      avatar: "/assets/images/avatars/aqua-flow-utilities.jpg",
      name: "Aqua Flow Utilities",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, -2, upcomingDay2, 8, 30),
      amountCents: -10000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/ecofuel-energy.jpg",
      name: "EcoFuel Energy",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, -2, upcomingDay1, 9, 15),
      amountCents: -3500,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/bytewise.jpg",
      name: "ByteWise",
      category: "Lifestyle",
      date: buildUtcDateInRelativeMonth(anchor, -2, dueSoonDay2, 11, 0),
      amountCents: -4999,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/nimbus-data-storage.jpg",
      name: "Nimbus Data Storage",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, -2, dueSoonDay1, 10, 30),
      amountCents: -999,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/metro-transit.jpg",
      name: "Metro Transit Pass",
      category: "Transportation",
      date: buildUtcDateInRelativeMonth(anchor, -2, 18, 8, 20),
      amountCents: -3200,
      recurring: false,
    },
    {
      avatar: "/assets/images/avatars/pixel-playground.jpg",
      name: "Pixel Playground",
      category: "Entertainment",
      date: buildUtcDateInRelativeMonth(anchor, -2, paidDay4, 10, 0),
      amountCents: -1000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/elevate-education.jpg",
      name: "Elevate Education",
      category: "Education",
      date: buildUtcDateInRelativeMonth(anchor, -2, paidDay3, 9, 0),
      amountCents: -5000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/serenity-spa-and-wellness.jpg",
      name: "Serenity Spa & Wellness",
      category: "Personal Care",
      date: buildUtcDateInRelativeMonth(anchor, -2, paidDay2, 15, 10),
      amountCents: -3000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/spark-electric-solutions.jpg",
      name: "Spark Electric Solutions",
      category: "Bills",
      date: buildUtcDateInRelativeMonth(anchor, -2, paidDay1, 8, 0),
      amountCents: -10000,
      recurring: true,
    },
    {
      avatar: "/assets/images/avatars/acme-payroll.jpg",
      name: "Acme Corp Payroll",
      category: "General",
      date: buildUtcDateInRelativeMonth(anchor, -2, 1, 7, 0),
      amountCents: 381425,
      recurring: false,
    },
  ];

  return Object.freeze(items.map((item) => Object.freeze(item)));
}

export const STARTER_TRANSACTION_COUNT = buildStarterTransactions(
  new Date("2027-01-19T14:23:11.000Z"),
).length;
