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

export const STARTER_REFERENCE_DATE = new Date("2024-08-19T14:23:11.000Z");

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

export const STARTER_TRANSACTIONS: readonly StarterTransactionSeed[] =
  Object.freeze([
    // August 2024 (latest timestamp = 2024-08-19T14:23:11.000Z)
    Object.freeze({
      avatar: "/assets/images/avatars/emma-richardson.jpg",
      name: "Emma Richardson",
      category: "General",
      date: new Date("2024-08-19T14:23:11.000Z"),
      amountCents: 7550,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/savory-bites-bistro.jpg",
      name: "Savory Bites Bistro",
      category: "Dining Out",
      date: new Date("2024-08-19T11:45:00.000Z"),
      amountCents: -5550,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/daniel-carter.jpg",
      name: "Daniel Carter",
      category: "General",
      date: new Date("2024-08-18T09:30:00.000Z"),
      amountCents: -4230,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/sun-park.jpg",
      name: "Sun Park",
      category: "General",
      date: new Date("2024-08-17T16:12:00.000Z"),
      amountCents: 12000,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/urban-services-hub.jpg",
      name: "Urban Services Hub",
      category: "General",
      date: new Date("2024-08-17T08:15:00.000Z"),
      amountCents: -6500,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/pixel-playground.jpg",
      name: "Pixel Playground",
      category: "Entertainment",
      date: new Date("2024-08-15T10:00:00.000Z"),
      amountCents: -1000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/green-basket-grocer.jpg",
      name: "Green Basket Grocer",
      category: "Groceries",
      date: new Date("2024-08-14T17:20:00.000Z"),
      amountCents: -8420,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/swift-ride-share.jpg",
      name: "Swift Ride Share",
      category: "Transportation",
      date: new Date("2024-08-12T19:05:00.000Z"),
      amountCents: -2450,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/elevate-education.jpg",
      name: "Elevate Education",
      category: "Education",
      date: new Date("2024-08-11T09:00:00.000Z"),
      amountCents: -5000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/urban-thread-co.jpg",
      name: "Urban Thread Co.",
      category: "Shopping",
      date: new Date("2024-08-09T13:40:00.000Z"),
      amountCents: -6800,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/serenity-spa-and-wellness.jpg",
      name: "Serenity Spa & Wellness",
      category: "Personal Care",
      date: new Date("2024-08-05T15:10:00.000Z"),
      amountCents: -3000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/luna-cafe.jpg",
      name: "Luna Cafe",
      category: "Dining Out",
      date: new Date("2024-08-04T12:15:00.000Z"),
      amountCents: -1850,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/spark-electric-solutions.jpg",
      name: "Spark Electric Solutions",
      category: "Bills",
      date: new Date("2024-08-02T08:00:00.000Z"),
      amountCents: -10000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/acme-payroll.jpg",
      name: "Acme Corp Payroll",
      category: "General",
      date: new Date("2024-08-01T07:00:00.000Z"),
      amountCents: 381425,
      recurring: false,
    }),

    // July 2024 (includes Paid, Due Soon [21, 23], and Upcoming [28, 29] bills relative to day 19)
    Object.freeze({
      avatar: "/assets/images/avatars/aqua-flow-utilities.jpg",
      name: "Aqua Flow Utilities",
      category: "Bills",
      date: new Date("2024-07-29T08:30:00.000Z"),
      amountCents: -10000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/ecofuel-energy.jpg",
      name: "EcoFuel Energy",
      category: "Bills",
      date: new Date("2024-07-28T09:15:00.000Z"),
      amountCents: -3500,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/harbor-fresh-market.jpg",
      name: "Harbor Fresh Market",
      category: "Groceries",
      date: new Date("2024-07-25T16:45:00.000Z"),
      amountCents: -9240,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/bytewise.jpg",
      name: "ByteWise",
      category: "Lifestyle",
      date: new Date("2024-07-23T11:00:00.000Z"),
      amountCents: -4999,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/nimbus-data-storage.jpg",
      name: "Nimbus Data Storage",
      category: "Bills",
      date: new Date("2024-07-21T10:30:00.000Z"),
      amountCents: -999,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/pixel-playground.jpg",
      name: "Pixel Playground",
      category: "Entertainment",
      date: new Date("2024-07-15T10:00:00.000Z"),
      amountCents: -1000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/elevate-education.jpg",
      name: "Elevate Education",
      category: "Education",
      date: new Date("2024-07-11T09:00:00.000Z"),
      amountCents: -5000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/serenity-spa-and-wellness.jpg",
      name: "Serenity Spa & Wellness",
      category: "Personal Care",
      date: new Date("2024-07-05T15:10:00.000Z"),
      amountCents: -3000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/spark-electric-solutions.jpg",
      name: "Spark Electric Solutions",
      category: "Bills",
      date: new Date("2024-07-02T08:00:00.000Z"),
      amountCents: -10000,
      recurring: true,
    }),

    // June 2024
    Object.freeze({
      avatar: "/assets/images/avatars/aqua-flow-utilities.jpg",
      name: "Aqua Flow Utilities",
      category: "Bills",
      date: new Date("2024-06-29T08:30:00.000Z"),
      amountCents: -10000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/ecofuel-energy.jpg",
      name: "EcoFuel Energy",
      category: "Bills",
      date: new Date("2024-06-28T09:15:00.000Z"),
      amountCents: -3500,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/bytewise.jpg",
      name: "ByteWise",
      category: "Lifestyle",
      date: new Date("2024-06-23T11:00:00.000Z"),
      amountCents: -4999,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/nimbus-data-storage.jpg",
      name: "Nimbus Data Storage",
      category: "Bills",
      date: new Date("2024-06-21T10:30:00.000Z"),
      amountCents: -999,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/metro-transit.jpg",
      name: "Metro Transit Pass",
      category: "Transportation",
      date: new Date("2024-06-18T08:20:00.000Z"),
      amountCents: -3200,
      recurring: false,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/pixel-playground.jpg",
      name: "Pixel Playground",
      category: "Entertainment",
      date: new Date("2024-06-15T10:00:00.000Z"),
      amountCents: -1000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/elevate-education.jpg",
      name: "Elevate Education",
      category: "Education",
      date: new Date("2024-06-11T09:00:00.000Z"),
      amountCents: -5000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/serenity-spa-and-wellness.jpg",
      name: "Serenity Spa & Wellness",
      category: "Personal Care",
      date: new Date("2024-06-05T15:10:00.000Z"),
      amountCents: -3000,
      recurring: true,
    }),
    Object.freeze({
      avatar: "/assets/images/avatars/spark-electric-solutions.jpg",
      name: "Spark Electric Solutions",
      category: "Bills",
      date: new Date("2024-06-02T08:00:00.000Z"),
      amountCents: -10000,
      recurring: true,
    }),
  ]);
