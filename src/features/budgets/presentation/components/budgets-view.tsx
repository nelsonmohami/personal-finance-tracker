"use client";

import { useMemo, useState } from "react";
import { TRANSACTION_CATEGORIES } from "@/shared/domain";
import { MonthSelector } from "@/shared/presentation/components/layout/month-selector";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import type {
  BudgetsSummaryDto,
  BudgetSummaryItemDto,
} from "@/features/budgets/application";
import { BudgetCard } from "./budget-card";
import { BudgetFormDialog } from "./budget-form-dialog";
import { DeleteBudgetDialog } from "./delete-budget-dialog";
import { SpendingSummaryCard } from "./spending-summary-card";

export interface BudgetsViewProps {
  readonly data: BudgetsSummaryDto;
}

export function BudgetsView({ data }: BudgetsViewProps) {
  const [formState, setFormState] = useState<{
    readonly open: boolean;
    readonly mode: "create" | "edit";
    readonly budget: BudgetSummaryItemDto | null;
  }>({ open: false, mode: "create", budget: null });

  const [deleteTarget, setDeleteTarget] =
    useState<BudgetSummaryItemDto | null>(null);

  const usedCategories = useMemo(
    () => new Set(data.budgets.map((budget) => budget.category)),
    [data.budgets],
  );

  const usedThemes = useMemo(
    () => new Set(data.budgets.map((budget) => budget.themeHex.toLowerCase())),
    [data.budgets],
  );

  const allCategoriesUsed =
    usedCategories.size >= TRANSACTION_CATEGORIES.length;

  return (
    <>
      <PageHeader
        title="Budgets"
        action={
          <div className="flex flex-wrap items-center gap-space-150">
            <MonthSelector
              activeMonthKey={data.monthNavigation.activeMonthKey}
              activeMonthLabel={data.monthNavigation.activeMonthLabel}
              previousMonthKey={data.monthNavigation.previousMonthKey}
              nextMonthKey={data.monthNavigation.nextMonthKey}
              currentMonthKey={data.monthNavigation.currentMonthKey}
              isCurrentMonth={data.monthNavigation.isCurrentMonth}
            />
            <button
              type="button"
              disabled={allCategoriesUsed}
              onClick={() =>
                setFormState({ open: true, mode: "create", budget: null })
              }
              className="inline-flex h-[45px] items-center justify-center rounded-lg bg-grey-900 px-space-200 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              + Add New Budget
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-space-300 xl:grid-cols-[428px_1fr]">
        <SpendingSummaryCard data={data} />

        {data.budgets.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-space-250 rounded-xl bg-white px-space-300 py-space-500 text-center">
            <div className="flex max-w-md flex-col gap-space-100">
              <h2 className="text-preset-2 text-grey-900">No budgets yet</h2>
              <p className="text-preset-4 text-grey-500">
                Create your first category budget to monitor monthly spending
                and track how much remains before you reach your limit.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setFormState({ open: true, mode: "create", budget: null })
              }
              className="inline-flex h-[53px] items-center justify-center rounded-lg bg-grey-900 px-space-250 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
            >
              + Add New Budget
            </button>
          </section>
        ) : (
          <section
            aria-label="Category budgets"
            className="flex flex-col gap-space-300"
          >
            {data.budgets.map((budget) => (
              <BudgetCard
                key={budget.id}
                budget={budget}
                onEdit={(target) =>
                  setFormState({ open: true, mode: "edit", budget: target })
                }
                onDelete={(target) => setDeleteTarget(target)}
              />
            ))}
          </section>
        )}
      </div>

      <BudgetFormDialog
        open={formState.open}
        onOpenChange={(open) =>
          setFormState((prev) => ({ ...prev, open }))
        }
        mode={formState.mode}
        budget={formState.budget}
        usedCategories={usedCategories}
        usedThemes={usedThemes}
        currencySymbol={data.currencySymbol}
      />

      <DeleteBudgetDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
        budget={deleteTarget}
      />
    </>
  );
}
