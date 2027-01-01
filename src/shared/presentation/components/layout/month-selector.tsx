"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigationProgress } from "./navigation-progress-bar";

export interface MonthSelectorProps {
  readonly activeMonthKey: string;
  readonly activeMonthLabel: string;
  readonly previousMonthKey: string;
  readonly nextMonthKey: string | null;
  readonly currentMonthKey: string;
  readonly isCurrentMonth: boolean;
  readonly allowAllTime?: boolean;
  readonly isAllTime?: boolean;
}

export function MonthSelector({
  activeMonthLabel,
  previousMonthKey,
  nextMonthKey,
  currentMonthKey,
  isCurrentMonth,
  allowAllTime = false,
  isAllTime = false,
}: MonthSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { start } = useNavigationProgress();

  function navigateToMonth(targetMonth: string | null) {
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("page");

    if (targetMonth === null || targetMonth === currentMonthKey) {
      nextParams.delete("month");
    } else {
      nextParams.set("month", targetMonth);
    }

    const queryString = nextParams.toString();
    const href = queryString.length > 0 ? `${pathname}?${queryString}` : pathname;
    start();
    router.push(href);
  }

  return (
    <div
      role="group"
      aria-label="Financial month navigation"
      className="inline-flex flex-wrap items-center gap-space-100"
    >
      <div className="inline-flex h-[45px] items-center rounded-lg border border-beige-500 bg-white px-space-100">
        <button
          type="button"
          onClick={() => navigateToMonth(previousMonthKey)}
          aria-label="Previous financial month"
          className="inline-flex size-8 items-center justify-center rounded-md text-grey-900 transition-colors hover:bg-beige-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>

        <span
          aria-live="polite"
          className="inline-flex min-w-[140px] items-center justify-center gap-space-100 px-space-150 text-preset-4-bold text-grey-900"
        >
          <CalendarDays
            className="size-4 shrink-0 text-grey-500"
            aria-hidden="true"
          />
          <span>{isAllTime ? "All Time" : activeMonthLabel}</span>
        </span>

        <button
          type="button"
          disabled={isAllTime || nextMonthKey === null}
          onClick={() => {
            if (nextMonthKey !== null) {
              navigateToMonth(nextMonthKey);
            }
          }}
          aria-label="Next financial month"
          className="inline-flex size-8 items-center justify-center rounded-md text-grey-900 transition-colors hover:bg-beige-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>

      {!isCurrentMonth && !isAllTime ? (
        <button
          type="button"
          onClick={() => navigateToMonth(currentMonthKey)}
          className="inline-flex h-[45px] items-center justify-center rounded-lg border border-beige-500 bg-white px-space-150 text-preset-5-bold text-grey-900 transition-colors hover:border-grey-900 hover:bg-beige-100/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900"
        >
          Current
        </button>
      ) : null}

      {allowAllTime ? (
        <button
          type="button"
          onClick={() =>
            navigateToMonth(isAllTime ? currentMonthKey : "all")
          }
          aria-pressed={isAllTime}
          className={`inline-flex h-[45px] items-center justify-center rounded-lg border px-space-150 text-preset-5-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 ${
            isAllTime
              ? "border-grey-900 bg-grey-900 text-white"
              : "border-beige-500 bg-white text-grey-900 hover:border-grey-900 hover:bg-beige-100/60"
          }`}
        >
          {isAllTime ? "Showing All" : "All Time"}
        </button>
      ) : null}
    </div>
  );
}
