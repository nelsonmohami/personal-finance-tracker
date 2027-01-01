import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./auth";

const CANONICAL_CATEGORIES_SQL = sql`'Entertainment', 'Bills', 'Groceries', 'Dining Out', 'Transportation', 'Personal Care', 'Education', 'Lifestyle', 'Shopping', 'General', 'Pots'`;
const TRANSACTION_SOURCES_SQL = sql`'manual', 'csv_import', 'pdf_import', 'bank_sync'`;
const ONBOARDING_STATUS_SQL = sql`'pending', 'completed', 'skipped'`;

export const accountBalances = pgTable(
  "account_balances",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" })
      .unique(),
    currentCents: bigint("current_cents", { mode: "number" }).notNull(),
    incomeCents: bigint("income_cents", { mode: "number" }).notNull(),
    expensesCents: bigint("expenses_cents", { mode: "number" }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("account_balances_current_non_negative", sql`${table.currentCents} >= 0`),
    check("account_balances_income_non_negative", sql`${table.incomeCents} >= 0`),
    check("account_balances_expenses_non_negative", sql`${table.expensesCents} >= 0`),
  ],
);

export const transactions = pgTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    avatar: text("avatar").notNull(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    date: timestamp("date", { withTimezone: true }).notNull(),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    recurring: boolean("recurring").notNull().default(false),
    source: text("source").notNull().default("manual"),
    externalId: text("external_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "transactions_category_check",
      sql`${table.category} IN (${CANONICAL_CATEGORIES_SQL})`,
    ),
    check(
      "transactions_source_check",
      sql`${table.source} IN (${TRANSACTION_SOURCES_SQL})`,
    ),
    index("transactions_user_date_idx").on(table.userId, table.date.desc()),
    index("transactions_user_category_date_idx").on(
      table.userId,
      table.category,
      table.date.desc(),
    ),
    index("transactions_user_recurring_idx").on(table.userId, table.recurring),
    uniqueIndex("transactions_user_external_id_unique")
      .on(table.userId, table.externalId)
      .where(sql`${table.externalId} IS NOT NULL`),
  ],
);

export const budgets = pgTable(
  "budgets",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    maximumCents: bigint("maximum_cents", { mode: "number" }).notNull(),
    theme: text("theme").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("budgets_user_category_unique").on(table.userId, table.category),
    check(
      "budgets_category_check",
      sql`${table.category} IN (${CANONICAL_CATEGORIES_SQL})`,
    ),
    check("budgets_maximum_positive", sql`${table.maximumCents} > 0`),
  ],
);

export const pots = pgTable(
  "pots",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 30 }).notNull(),
    targetCents: bigint("target_cents", { mode: "number" }).notNull(),
    totalCents: bigint("total_cents", { mode: "number" }).notNull().default(0),
    theme: text("theme").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("pots_user_id_idx").on(table.userId),
    check(
      "pots_name_length_check",
      sql`char_length(btrim(${table.name})) BETWEEN 1 AND 30`,
    ),
    check("pots_target_positive", sql`${table.targetCents} > 0`),
    check("pots_total_non_negative", sql`${table.totalCents} >= 0`),
  ],
);

export const userEngagementPreferences = pgTable(
  "user_engagement_preferences",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    onboardingStatus: text("onboarding_status").notNull().default("pending"),
    remindBillsDueSoon: boolean("remind_bills_due_soon")
      .notNull()
      .default(true),
    remindAddToPot: boolean("remind_add_to_pot").notNull().default(true),
    remindUncategorizedTransactions: boolean(
      "remind_uncategorized_transactions",
    )
      .notNull()
      .default(true),
    notifyBudgetOverspending: boolean("notify_budget_overspending")
      .notNull()
      .default(true),
    notifyUncategorizedTransactions: boolean(
      "notify_uncategorized_transactions",
    )
      .notNull()
      .default(true),
    notifyWeeklySpendingReport: boolean("notify_weekly_spending_report")
      .notNull()
      .default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "user_engagement_onboarding_status_check",
      sql`${table.onboardingStatus} IN (${ONBOARDING_STATUS_SQL})`,
    ),
  ],
);
