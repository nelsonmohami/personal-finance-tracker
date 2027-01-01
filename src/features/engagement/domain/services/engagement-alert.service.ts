import { Currency, Money, type TransactionCategoryValue } from "@/shared/domain";
import type { EngagementPreferences } from "../entities/engagement-preferences";

export type EngagementItemKind = "reminder" | "notification";
export type EngagementItemSeverity = "info" | "warning" | "critical";

export interface EngagementAlertItem {
  readonly id: string;
  readonly kind: EngagementItemKind;
  readonly severity: EngagementItemSeverity;
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly actionLabel: string;
}

export interface BudgetOverspendInput {
  readonly category: TransactionCategoryValue;
  readonly spent: Money;
  readonly maximum: Money;
}

export interface EngagementEvaluationInput {
  readonly preferences: EngagementPreferences;
  readonly currency: Currency;
  readonly dueSoonBillsCount: number;
  readonly dueSoonBillsTotal: Money;
  readonly incompletePotsCount: number;
  readonly hasRecentPotDeposit: boolean;
  readonly uncategorizedExpenseCount: number;
  readonly budgets: readonly BudgetOverspendInput[];
}

export class EngagementAlertService {
  static evaluate(
    input: EngagementEvaluationInput,
  ): readonly EngagementAlertItem[] {
    const items: EngagementAlertItem[] = [];
    const { preferences, currency } = input;

    // 1. Notification: Budget overspending (>= 100% critical, >= 80% warning)
    if (preferences.notifyBudgetOverspending) {
      for (const budget of input.budgets) {
        if (budget.maximum.cents <= 0) {
          continue;
        }
        if (budget.spent.greaterThan(budget.maximum)) {
          const overBy = budget.spent.subtract(budget.maximum);
          items.push({
            id: `budget-over-${budget.category}`,
            kind: "notification",
            severity: "critical",
            title: `${budget.category} budget exceeded`,
            description: `You have exceeded your ${budget.category} budget by ${overBy.format(currency)} (${budget.spent.format(currency)} of ${budget.maximum.format(currency)}).`,
            href: "/budgets",
            actionLabel: "Review Budget",
          });
        } else if (budget.spent.percentageOf(budget.maximum) >= 80) {
          const pct = Math.round(budget.spent.percentageOf(budget.maximum));
          items.push({
            id: `budget-near-${budget.category}`,
            kind: "notification",
            severity: "warning",
            title: `${budget.category} budget at ${pct}%`,
            description: `You have spent ${budget.spent.format(currency)} of your ${budget.maximum.format(currency)} ${budget.category} limit.`,
            href: "/budgets",
            actionLabel: "View Budgets",
          });
        }
      }
    }

    // 2. Reminder: Bills due soon
    if (preferences.remindBillsDueSoon && input.dueSoonBillsCount > 0) {
      items.push({
        id: "reminder-bills-due-soon",
        kind: "reminder",
        severity: "warning",
        title: `${input.dueSoonBillsCount} bill${input.dueSoonBillsCount === 1 ? "" : "s"} due soon`,
        description: `${input.dueSoonBillsTotal.format(currency)} in recurring bills is due within the next 5 days.`,
        href: "/recurring-bills",
        actionLabel: "View Bills",
      });
    }

    // 3. Notification / Reminder: Uncategorized transactions ("General" expenses)
    if (
      (preferences.notifyUncategorizedTransactions ||
        preferences.remindUncategorizedTransactions) &&
      input.uncategorizedExpenseCount > 0
    ) {
      items.push({
        id: "uncategorized-transactions",
        kind: preferences.notifyUncategorizedTransactions
          ? "notification"
          : "reminder",
        severity: "info",
        title: `${input.uncategorizedExpenseCount} uncategorized transaction${input.uncategorizedExpenseCount === 1 ? "" : "s"}`,
        description: `Assign specific spending categories to your General transactions for more accurate budgets.`,
        href: "/transactions?category=General",
        actionLabel: "Categorize",
      });
    }

    // 4. Reminder: Add to savings pot
    if (
      preferences.remindAddToPot &&
      input.incompletePotsCount > 0 &&
      !input.hasRecentPotDeposit
    ) {
      items.push({
        id: "reminder-add-to-pot",
        kind: "reminder",
        severity: "info",
        title: "Keep your savings pots growing",
        description: `You have ${input.incompletePotsCount} active savings pot${input.incompletePotsCount === 1 ? "" : "s"} below target with no contributions in the last 14 days.`,
        href: "/pots",
        actionLabel: "Add to Pot",
      });
    }

    return Object.freeze(items);
  }
}
