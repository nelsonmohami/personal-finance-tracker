"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import {
  FinancialMonth,
  MAX_FINANCIAL_MONTH_START_DAY,
  MIN_FINANCIAL_MONTH_START_DAY,
} from "@/shared/domain";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/presentation/components/ui/select";
import { toast } from "@/shared/presentation/components/ui/sonner";
import type { UserProfileDto } from "@/features/identity/application";
import { updateFinancialMonthStartDayAction } from "../actions/profile.actions";

const START_DAY_OPTIONS = Array.from(
  { length: MAX_FINANCIAL_MONTH_START_DAY - MIN_FINANCIAL_MONTH_START_DAY + 1 },
  (_, index) => index + MIN_FINANCIAL_MONTH_START_DAY,
);

function formatOrdinal(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${day}th`;
  }
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export interface FinancialMonthCardProps {
  readonly profile: UserProfileDto;
}

export function FinancialMonthCard({ profile }: FinancialMonthCardProps) {
  const [startDay, setStartDay] = useState<number>(
    profile.financialMonthStartDay,
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { start, done } = useNavigationProgress();

  const isDirty = startDay !== profile.financialMonthStartDay;

  const previewLabel = useMemo(() => {
    const fm = FinancialMonth.fromDate(new Date(), startDay);
    return fm.label;
  }, [startDay]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    start();
    startTransition(async () => {
      try {
        const result = await updateFinancialMonthStartDayAction({
          financialMonthStartDay: startDay,
        });
        if (!result.ok) {
          const message =
            result.error ??
            result.fieldErrors?.financialMonthStartDay ??
            "Could not update financial month start day.";
          setError(message);
          toast.error(message);
          return;
        }
        toast.success(
          `Financial month now starts on the ${formatOrdinal(startDay)} of each month.`,
        );
        router.refresh();
      } catch {
        const fallback = "Something went wrong. Please try again.";
        setError(fallback);
        toast.error(fallback);
      } finally {
        done();
      }
    });
  }

  return (
    <section
      aria-labelledby="financial-month-heading"
      className="flex flex-col gap-space-300 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      <div className="flex flex-col gap-space-50">
        <h2
          id="financial-month-heading"
          className="text-preset-2 text-grey-900"
        >
          Financial Month
        </h2>
        <p className="text-preset-4 text-grey-500">
          Choose which day of the month your financial cycle begins (for
          example, your payday on the 25th). Transactions, budgets, recurring
          bills, and Overview summaries will group by this cycle.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-space-200 sm:flex-row sm:items-end"
      >
        <div className="flex flex-1 flex-col gap-space-50">
          <label
            htmlFor="profile-financial-month-select"
            className="text-preset-5-bold text-grey-500"
          >
            Month Start Day
          </label>
          <Select
            value={String(startDay)}
            onValueChange={(val) => setStartDay(Number.parseInt(val, 10))}
          >
            <SelectTrigger id="profile-financial-month-select" className="w-full">
              <SelectValue placeholder="Select start day" />
            </SelectTrigger>
            <SelectContent>
              {START_DAY_OPTIONS.map((day) => (
                <SelectItem key={day} value={String(day)}>
                  {formatOrdinal(day)} of each month
                  {day === 1 ? " (Calendar month)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <button
          type="submit"
          disabled={isPending || !isDirty}
          className="inline-flex h-[45px] shrink-0 items-center justify-center rounded-lg bg-grey-900 px-space-300 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Save Cycle"}
        </button>
      </form>

      <div className="flex items-center gap-space-150 rounded-lg bg-beige-100 px-space-200 py-space-150 text-preset-4 text-grey-900">
        <CalendarDays
          className="size-4 shrink-0 text-green"
          aria-hidden="true"
        />
        <span>
          Active period preview:{" "}
          <strong className="text-preset-4-bold">{previewLabel}</strong>
        </span>
      </div>

      {error ? (
        <p role="alert" className="text-preset-5 text-red">
          {error}
        </p>
      ) : null}
    </section>
  );
}
