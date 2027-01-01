"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronRight,
  Info,
  Settings,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { cn } from "@/shared/presentation/lib/utils";
import type { EngagementSummaryDto } from "@/features/engagement/application";

export interface NotificationCenterButtonProps {
  readonly summary: EngagementSummaryDto;
  readonly variant?: "default" | "sidebar" | "topbar";
}

export function NotificationCenterButton({
  summary,
  variant = "default",
}: NotificationCenterButtonProps) {
  const [open, setOpen] = useState(false);

  const badgeCount = summary.activeCount;
  const ariaLabel =
    badgeCount > 0
      ? `Notifications and reminders (${badgeCount} active)`
      : "Notifications and reminders";

  return (
    <>
      {variant === "sidebar" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title={badgeCount > 0 ? `Alerts (${badgeCount} active)` : "Alerts"}
          aria-label={ariaLabel}
          className="group relative flex h-[56px] w-full cursor-pointer items-center gap-space-200 rounded-r-xl border-l-4 border-transparent py-space-200 pl-[28px] pr-space-400 text-sidebar-foreground transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset group-data-[minimized=true]/sidebar:pr-0"
        >
          <span className="relative inline-flex shrink-0 items-center justify-center">
            <Bell
              className="size-5 text-sidebar-foreground transition-colors group-hover:text-white"
              aria-hidden="true"
            />
            {badgeCount > 0 ? (
              <span className="absolute -top-1.5 -right-2 hidden min-w-4 items-center justify-center rounded-full bg-red px-1 py-0.5 text-[10px] font-bold leading-none text-white group-data-[minimized=true]/sidebar:inline-flex">
                {badgeCount}
              </span>
            ) : null}
          </span>
          <span className="text-preset-3 truncate group-data-[minimized=true]/sidebar:hidden">
            Alerts
          </span>
          {badgeCount > 0 ? (
            <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-red px-1.5 py-0.5 text-[11px] font-bold leading-none text-white group-data-[minimized=true]/sidebar:hidden">
              {badgeCount}
            </span>
          ) : null}
        </button>
      ) : variant === "topbar" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title={badgeCount > 0 ? `Alerts (${badgeCount} active)` : "Alerts"}
          aria-label={ariaLabel}
          className="relative inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-sidebar-foreground transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <Bell className="size-5" aria-hidden="true" />
          {badgeCount > 0 ? (
            <span className="absolute top-1 right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-red px-1 py-0.5 text-[10px] font-bold leading-none text-white">
              {badgeCount}
            </span>
          ) : null}
        </button>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          aria-label={ariaLabel}
          className="relative h-[45px] shrink-0 gap-space-100 rounded-lg border-beige-500 bg-white px-space-150 text-preset-4-bold text-grey-900 hover:border-grey-900 hover:bg-beige-100/60 focus-visible:ring-2 focus-visible:ring-grey-900"
        >
          <Bell className="size-4" aria-hidden="true" />
          <span>Alerts</span>
          {badgeCount > 0 ? (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-red px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
              {badgeCount}
            </span>
          ) : null}
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
          <DialogHeader className="gap-space-100 text-left">
            <DialogTitle className="text-preset-1 text-grey-900">
              Reminders &amp; Notifications
            </DialogTitle>
            <DialogDescription className="text-preset-4 text-grey-500">
              Live financial reminders, budget alerts, and your weekly spending
              summary.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-space-250 pt-space-100">
            {/* Weekly Spending Report */}
            {summary.weeklyReport ? (
              <section
                aria-label="Weekly spending report"
                className="flex flex-col gap-space-150 rounded-xl bg-beige-100 p-space-200"
              >
                <div className="flex flex-wrap items-center justify-between gap-space-100">
                  <span className="text-preset-4-bold text-grey-900">
                    Weekly Spending Report
                  </span>
                  <span className="text-preset-5 text-grey-500">
                    {summary.weeklyReport.periodLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-space-150">
                  <span className="text-preset-1 text-grey-900 tabular-nums">
                    {summary.weeklyReport.formattedTotalSpent}
                  </span>
                  {summary.weeklyReport.deltaPercent !== null ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 text-preset-5-bold",
                        summary.weeklyReport.deltaPercent > 0
                          ? "text-red"
                          : "text-green",
                      )}
                    >
                      {summary.weeklyReport.deltaPercent > 0 ? (
                        <TrendingUp className="size-3.5" aria-hidden="true" />
                      ) : (
                        <TrendingDown className="size-3.5" aria-hidden="true" />
                      )}
                      {summary.weeklyReport.deltaPercent > 0 ? "+" : ""}
                      {summary.weeklyReport.deltaPercent}% vs prior 7 days (
                      {summary.weeklyReport.formattedPreviousWeekSpent})
                    </span>
                  ) : (
                    <span className="text-preset-5 text-grey-500">
                      {summary.weeklyReport.transactionCount} expense
                      {summary.weeklyReport.transactionCount === 1 ? "" : "s"}
                    </span>
                  )}
                </div>

                {summary.weeklyReport.topCategory ? (
                  <p className="text-preset-5 text-grey-500">
                    Top category:{" "}
                    <strong className="text-grey-900">
                      {summary.weeklyReport.topCategory}
                    </strong>{" "}
                    ({summary.weeklyReport.formattedTopCategorySpent})
                  </p>
                ) : (
                  <p className="text-preset-5 text-grey-500">
                    No expenses recorded in the last 7 days.
                  </p>
                )}
              </section>
            ) : null}

            {/* Active Reminders & Notifications */}
            {summary.alerts.length === 0 ? (
              <div className="flex items-center gap-space-150 rounded-xl border border-grey-100 p-space-200 text-preset-4 text-grey-500">
                <CheckCircle2
                  className="size-5 shrink-0 text-green"
                  aria-hidden="true"
                />
                <span>
                  You&rsquo;re all caught up! No active alerts or reminders
                  right now.
                </span>
              </div>
            ) : (
              <ul className="flex flex-col gap-space-150">
                {summary.alerts.map((item) => (
                  <li
                    key={item.id}
                    className={cn(
                      "flex flex-col gap-space-100 rounded-xl border p-space-200",
                      item.severity === "critical"
                        ? "border-red/30 bg-red/5"
                        : item.severity === "warning"
                          ? "border-orange/30 bg-beige-100/70"
                          : "border-grey-100 bg-white",
                    )}
                  >
                    <div className="flex items-start justify-between gap-space-150">
                      <div className="flex items-start gap-space-100">
                        {item.severity === "critical" ||
                        item.severity === "warning" ? (
                          <AlertTriangle
                            className={cn(
                              "mt-0.5 size-4 shrink-0",
                              item.severity === "critical"
                                ? "text-red"
                                : "text-orange",
                            )}
                            aria-hidden="true"
                          />
                        ) : (
                          <Info
                            className="mt-0.5 size-4 shrink-0 text-green"
                            aria-hidden="true"
                          />
                        )}
                        <div className="flex flex-col gap-0.5">
                          <span className="text-preset-4-bold text-grey-900">
                            {item.title}
                          </span>
                          <span className="text-preset-5 text-grey-500">
                            {item.description}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 text-preset-5-bold text-grey-900 hover:text-green"
                      >
                        <span>{item.actionLabel}</span>
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex justify-end border-t border-grey-100 pt-space-150">
              <Button asChild variant="ghost" size="sm">
                <Link
                  href="/profile#notification-settings"
                  onClick={() => {
                    setOpen(false);
                    window.dispatchEvent(
                      new CustomEvent("focus-notification-settings"),
                    );
                  }}
                  className="inline-flex items-center gap-space-100 text-preset-5-bold text-grey-500 hover:text-grey-900"
                >
                  <Settings className="size-4" aria-hidden="true" />
                  <span>Manage notification settings</span>
                </Link>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
