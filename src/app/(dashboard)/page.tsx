import { Suspense } from "react";
import type { Metadata } from "next";
import { MonthSelector } from "@/shared/presentation/components/layout/month-selector";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { Skeleton } from "@/shared/presentation/components/ui/skeleton";
import { getContainer } from "@/infrastructure/container";
import { BalanceSummaryCards } from "@/features/balance/presentation";
import {
  NotificationCenterButton,
  OnboardingGuideDialog,
} from "@/features/engagement/presentation";
import { OverviewView } from "@/features/overview/presentation";
import { AddTransactionButton } from "@/features/transactions/presentation";

export const metadata: Metadata = {
  title: "Overview | Personal Finance Tracker",
};

function OverviewSkeleton() {
  return (
    <>
      <PageHeader title="Overview" />
      <div
        aria-busy="true"
        aria-label="Loading financial overview"
        className="flex flex-col gap-space-400"
      >
      <div className="grid grid-cols-1 gap-space-150 md:grid-cols-3 md:gap-space-300">
        <div className="flex flex-col gap-space-150 rounded-xl bg-grey-900 p-space-250 md:p-space-300">
          <Skeleton className="h-4 w-28 bg-white/20" />
          <Skeleton className="h-9 w-36 bg-white/25" />
        </div>
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            className="flex flex-col gap-space-150 rounded-xl bg-white p-space-250 md:p-space-300"
          >
            <Skeleton className="h-4 w-20 bg-grey-300/50" />
            <Skeleton className="h-9 w-36 bg-grey-300/65" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-space-300 xl:grid-cols-[minmax(0,608fr)_minmax(0,428fr)]">
        <div className="flex flex-col gap-space-300">
          <Skeleton className="h-[218px] w-full rounded-xl bg-grey-300/45" />
          <Skeleton className="h-[440px] w-full rounded-xl bg-grey-300/45" />
        </div>
        <div className="flex flex-col gap-space-300">
          <Skeleton className="h-[360px] w-full rounded-xl bg-grey-300/45" />
          <Skeleton className="h-[310px] w-full rounded-xl bg-grey-300/45" />
        </div>
      </div>
    </div>
    </>
  );
}

interface OverviewPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickFirst(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function OverviewContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const container = getContainer();
  const [session, resolvedSearchParams] = await Promise.all([
    container.sessionService.requireSession(),
    searchParams,
  ]);

  const [data, engagement] = await Promise.all([
    container.getDashboardOverviewUseCase.execute({
      userId: session.userId,
      currencyCode: session.currency,
      month: pickFirst(resolvedSearchParams.month),
      financialMonthStartDay: session.financialMonthStartDay,
    }),
    container.getEngagementSummaryUseCase.execute({
      userId: session.userId,
      currencyCode: session.currency,
      financialMonthStartDay: session.financialMonthStartDay,
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Overview"
        action={
          <div className="flex flex-wrap items-center gap-space-150">
            <div data-tour="month-selector" className="w-full sm:w-auto">
              <MonthSelector
                activeMonthKey={data.monthNavigation.activeMonthKey}
                activeMonthLabel={data.monthNavigation.activeMonthLabel}
                previousMonthKey={data.monthNavigation.previousMonthKey}
                nextMonthKey={data.monthNavigation.nextMonthKey}
                currentMonthKey={data.monthNavigation.currentMonthKey}
                isCurrentMonth={data.monthNavigation.isCurrentMonth}
              />
            </div>
            <div data-tour="notifications">
              <NotificationCenterButton summary={engagement} />
            </div>
            <AddTransactionButton currencySymbol={data.currencySymbol} />
          </div>
        }
      />
      <OnboardingGuideDialog
        initialStatus={engagement.preferences.onboardingStatus}
      />
      <div className="flex flex-col gap-space-400">
        <div data-tour="balance">
          <BalanceSummaryCards
            formattedCurrent={data.balance.formattedCurrent}
            formattedIncome={data.balance.formattedIncome}
            formattedExpenses={data.balance.formattedExpenses}
            currentCents={data.balance.currentCents}
            incomeCents={data.balance.incomeCents}
            expensesCents={data.balance.expensesCents}
            currencySymbol={data.currencySymbol}
            periodLabel={
              data.monthNavigation.isCurrentMonth
                ? undefined
                : data.monthNavigation.activeMonthLabel
            }
          />
        </div>
        <OverviewView data={data} />
      </div>
    </>
  );
}

export default function OverviewPage({ searchParams }: OverviewPageProps) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <OverviewContent searchParams={searchParams} />
    </Suspense>
  );
}
