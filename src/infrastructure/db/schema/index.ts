import { relations } from "drizzle-orm";
import { accounts, sessions, users, verifications } from "./auth";
import {
  accountBalances,
  budgets,
  pots,
  transactions,
  userEngagementPreferences,
} from "./finance";

export { accounts, sessions, users, verifications } from "./auth";
export {
  accountBalances,
  budgets,
  pots,
  transactions,
  userEngagementPreferences,
} from "./finance";

export const usersRelations = relations(users, ({ one, many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
  accountBalance: one(accountBalances),
  engagementPreferences: one(userEngagementPreferences),
  transactions: many(transactions),
  budgets: many(budgets),
  pots: many(pots),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const accountBalancesRelations = relations(
  accountBalances,
  ({ one }) => ({
    user: one(users, {
      fields: [accountBalances.userId],
      references: [users.id],
    }),
  }),
);

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
}));

export const budgetsRelations = relations(budgets, ({ one }) => ({
  user: one(users, {
    fields: [budgets.userId],
    references: [users.id],
  }),
}));

export const potsRelations = relations(pots, ({ one }) => ({
  user: one(users, {
    fields: [pots.userId],
    references: [users.id],
  }),
}));

export const userEngagementPreferencesRelations = relations(
  userEngagementPreferences,
  ({ one }) => ({
    user: one(users, {
      fields: [userEngagementPreferences.userId],
      references: [users.id],
    }),
  }),
);

export const schema = {
  users,
  sessions,
  accounts,
  verifications,
  accountBalances,
  transactions,
  budgets,
  pots,
  userEngagementPreferences,
  usersRelations,
  sessionsRelations,
  accountsRelations,
  accountBalancesRelations,
  transactionsRelations,
  budgetsRelations,
  potsRelations,
  userEngagementPreferencesRelations,
};
