"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shared/presentation/components/ui/button";
import { cn } from "@/shared/presentation/lib/utils";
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
    const href =
      queryString.length > 0 ? `${pathname}?${queryString}` : pathname;
    start();
    router.push(href);
  }

  return (
    <div
      role="group"
      aria-label="Financial month navigation"
      className="flex w-full min-w-0 flex-wrap items-center gap-space-100 sm:w-auto"
    >
      <div className="flex h-[45px] min-w-0 flex-1 items-center justify-between rounded-lg border border-beige-500 bg-white px-space-50 sm:flex-initial sm:px-space-100">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => navigateToMonth(previousMonthKey)}
          aria-label="Previous financial month"
          className="shrink-0 text-grey-900 hover:bg-beige-100 focus-visible:ring-2 focus-visible:ring-grey-900"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Button>

        <span
          aria-live="polite"
          className="inline-flex min-w-0 flex-1 items-center justify-center gap-space-100 px-space-100 text-preset-4-bold text-grey-900 sm:min-w-[132px] sm:flex-initial sm:px-space-150"
        >
          <CalendarDays
            className="size-4 shrink-0 text-grey-500"
            aria-hidden="true"
          />
          <span className="truncate">
            {isAllTime ? "All Time" : activeMonthLabel}
          </span>
        </span>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={isAllTime || nextMonthKey === null}
          onClick={() => {
            if (nextMonthKey !== null) {
              navigateToMonth(nextMonthKey);
            }
          }}
          aria-label="Next financial month"
          className="shrink-0 text-grey-900 hover:bg-beige-100 focus-visible:ring-2 focus-visible:ring-grey-900 disabled:opacity-35"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {!isCurrentMonth && !isAllTime ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => navigateToMonth(currentMonthKey)}
          className="h-[45px] shrink-0 rounded-lg border-beige-500 bg-white px-space-150 text-preset-5-bold text-grey-900 hover:border-grey-900 hover:bg-beige-100/60 focus-visible:ring-2 focus-visible:ring-grey-900"
        >
          Current
        </Button>
      ) : null}

      {allowAllTime ? (
        <Button
          type="button"
          variant={isAllTime ? "default" : "outline"}
          onClick={() => navigateToMonth(isAllTime ? currentMonthKey : "all")}
          aria-pressed={isAllTime}
          className={cn(
            "h-[45px] shrink-0 rounded-lg px-space-150 text-preset-5-bold focus-visible:ring-2 focus-visible:ring-grey-900",
            isAllTime
              ? "border-grey-900 bg-grey-900 text-white hover:bg-grey-500"
              : "border-beige-500 bg-white text-grey-900 hover:border-grey-900 hover:bg-beige-100/60",
          )}
        >
          {isAllTime ? "Showing All" : "All Time"}
        </Button>
      ) : null}
    </div>
  );
}
