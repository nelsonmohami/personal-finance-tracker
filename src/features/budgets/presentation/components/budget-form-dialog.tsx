"use client";

import { useState, useTransition } from "react";
import { ThemeColor, TRANSACTION_CATEGORIES } from "@/shared/domain";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { Input } from "@/shared/presentation/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/presentation/components/ui/select";
import { toast } from "@/shared/presentation/components/ui/sonner";
import type { BudgetSummaryItemDto } from "@/features/budgets/application";
import {
  createBudgetAction,
  updateBudgetAction,
} from "../actions/budget.actions";
import { budgetFormSchema } from "../schemas/budget.schema";

export interface BudgetFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly mode: "create" | "edit";
  readonly budget?: BudgetSummaryItemDto | null;
  readonly usedCategories: ReadonlySet<string>;
  readonly usedThemes: ReadonlySet<string>;
  readonly currencySymbol: string;
}

function getDefaultCategory(usedCategories: ReadonlySet<string>): string {
  const firstUnused = TRANSACTION_CATEGORIES.find(
    (category) => !usedCategories.has(category),
  );
  return firstUnused ?? TRANSACTION_CATEGORIES[0];
}

function getDefaultTheme(usedThemes: ReadonlySet<string>): string {
  const allThemes = ThemeColor.all();
  const firstUnused = allThemes.find(
    (color) => !usedThemes.has(color.hex.toLowerCase()),
  );
  return (firstUnused ?? allThemes[0]).hex;
}

function BudgetFormInner({
  mode,
  budget,
  usedCategories,
  usedThemes,
  currencySymbol,
  onClose,
}: {
  readonly mode: "create" | "edit";
  readonly budget?: BudgetSummaryItemDto | null;
  readonly usedCategories: ReadonlySet<string>;
  readonly usedThemes: ReadonlySet<string>;
  readonly currencySymbol: string;
  readonly onClose: () => void;
}) {
  const [category, setCategory] = useState<string>(
    mode === "edit" && budget
      ? budget.category
      : getDefaultCategory(usedCategories),
  );
  const [maximum, setMaximum] = useState<string>(
    mode === "edit" && budget ? (budget.maximumCents / 100).toFixed(2) : "",
  );
  const [theme, setTheme] = useState<string>(
    mode === "edit" && budget
      ? budget.themeHex
      : getDefaultTheme(usedThemes),
  );
  const [fieldErrors, setFieldErrors] = useState<
    Readonly<Record<string, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { start, done } = useNavigationProgress();

  const isEdit = mode === "edit" && budget != null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = budgetFormSchema.safeParse({ category, maximum, theme });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    start();
    startTransition(async () => {
      try {
        const result = isEdit
          ? await updateBudgetAction(budget.id, parsed.data)
          : await createBudgetAction(parsed.data);

        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {});
          const errorMessage =
            result.error ??
            (result.fieldErrors
              ? Object.values(result.fieldErrors)[0]
              : "Could not save budget. Please check the form and try again.");
          if (result.error) {
            setFormError(result.error);
          }
          toast.error(errorMessage);
          return;
        }

        toast.success(
          isEdit
            ? `Updated "${parsed.data.category}" budget.`
            : `Created "${parsed.data.category}" budget.`,
        );
        onClose();
      } catch {
        const fallback = "Something went wrong. Please try again.";
        setFormError(fallback);
        toast.error(fallback);
      } finally {
        done();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-space-250" noValidate>
      <div className="flex flex-col gap-space-200">
        {/* Budget Category */}
        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="budget-category-select"
            className="text-preset-5-bold text-grey-500"
          >
            Budget Category
          </label>
          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value);
              if (fieldErrors.category) {
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.category;
                  return next;
                });
              }
            }}
          >
            <SelectTrigger
              id="budget-category-select"
              aria-invalid={Boolean(fieldErrors.category)}
              className="w-full"
            >
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {TRANSACTION_CATEGORIES.map((option) => {
                const takenByOther =
                  usedCategories.has(option) &&
                  (!isEdit || budget.category !== option);
                return (
                  <SelectItem
                    key={option}
                    value={option}
                    disabled={takenByOther}
                  >
                    <span className="flex w-full items-center justify-between gap-space-200">
                      <span>{option}</span>
                      {takenByOther ? (
                        <span className="text-preset-5 text-grey-500">
                          Already used
                        </span>
                      ) : null}
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          {fieldErrors.category ? (
            <p role="alert" className="text-preset-5 text-red">
              {fieldErrors.category}
            </p>
          ) : null}
        </div>

        {/* Maximum Spend */}
        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="budget-maximum-input"
            className="text-preset-5-bold text-grey-500"
          >
            Maximum Spend
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-space-250 top-1/2 -translate-y-1/2 text-preset-4 text-beige-500"
            >
              {currencySymbol}
            </span>
            <Input
              id="budget-maximum-input"
              type="text"
              inputMode="decimal"
              placeholder="e.g. 2000"
              value={maximum}
              onChange={(event) => {
                setMaximum(event.target.value);
                if (fieldErrors.maximum) {
                  setFieldErrors((prev) => {
                    const next = { ...prev };
                    delete next.maximum;
                    return next;
                  });
                }
              }}
              aria-invalid={Boolean(fieldErrors.maximum)}
              className="pl-space-500"
            />
          </div>
          {fieldErrors.maximum ? (
            <p role="alert" className="text-preset-5 text-red">
              {fieldErrors.maximum}
            </p>
          ) : null}
        </div>

        {/* Theme */}
        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="budget-theme-select"
            className="text-preset-5-bold text-grey-500"
          >
            Theme
          </label>
          <Select value={theme} onValueChange={setTheme}>
            <SelectTrigger
              id="budget-theme-select"
              aria-invalid={Boolean(fieldErrors.theme)}
              className="w-full"
            >
              <SelectValue placeholder="Select theme color" />
            </SelectTrigger>
            <SelectContent>
              {ThemeColor.all().map((color) => {
                const takenByOther =
                  usedThemes.has(color.hex.toLowerCase()) &&
                  (!isEdit || budget.themeHex.toLowerCase() !== color.hex.toLowerCase());
                return (
                  <SelectItem key={color.hex} value={color.hex}>
                    <span className="flex w-full items-center justify-between gap-space-200">
                      <span className="flex items-center gap-space-150">
                        <span
                          className="size-4 shrink-0 rounded-full"
                          style={{ backgroundColor: color.hex }}
                          aria-hidden="true"
                        />
                        <span>{color.name}</span>
                      </span>
                      {takenByOther ? (
                        <span className="text-preset-5 text-grey-500">
                          Already used
                        </span>
                      ) : null}
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          {fieldErrors.theme ? (
            <p role="alert" className="text-preset-5 text-red">
              {fieldErrors.theme}
            </p>
          ) : null}
        </div>
      </div>

      {formError ? (
        <p role="alert" className="text-preset-5 text-red">
          {formError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="h-[53px] w-full rounded-lg bg-grey-900 px-space-200 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending
          ? isEdit
            ? "Saving Changes..."
            : "Adding Budget..."
          : isEdit
            ? "Save Changes"
            : "Add Budget"}
      </button>
    </form>
  );
}

export function BudgetFormDialog({
  open,
  onOpenChange,
  mode,
  budget,
  usedCategories,
  usedThemes,
  currencySymbol,
}: BudgetFormDialogProps) {
  const isEdit = mode === "edit" && budget != null;
  const formKey = isEdit ? `edit-${budget.id}-${budget.updatedAtIso}` : `create-${usedCategories.size}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            {isEdit ? "Edit Budget" : "Add New Budget"}
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            {isEdit
              ? "As your budgets change, feel free to update your spending limits."
              : "Choose a category to set a spending budget. These categories can help you monitor spending."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <BudgetFormInner
            key={formKey}
            mode={mode}
            budget={budget}
            usedCategories={usedCategories}
            usedThemes={usedThemes}
            currencySymbol={currencySymbol}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
