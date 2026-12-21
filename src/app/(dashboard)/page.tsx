import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { Skeleton } from "@/shared/presentation/components/ui/skeleton";
import { getContainer } from "@/infrastructure/container";
import { BalanceSummaryCards } from "@/features/balance/presentation";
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

async function OverviewContent() {
  const container = getContainer();
  const session = await container.sessionService.requireSession();

  const data = await container.getDashboardOverviewUseCase.execute({
    userId: session.userId,
    currencyCode: session.currency,
  });

  return (
    <>
      <PageHeader
        title="Overview"
        action={<AddTransactionButton currencySymbol={data.currencySymbol} />}
      />
      <div className="flex flex-col gap-space-400">
        <BalanceSummaryCards
          formattedCurrent={data.balance.formattedCurrent}
          formattedIncome={data.balance.formattedIncome}
          formattedExpenses={data.balance.formattedExpenses}
          currentCents={data.balance.currentCents}
          incomeCents={data.balance.incomeCents}
          expensesCents={data.balance.expensesCents}
          currencySymbol={data.currencySymbol}
        />
        <OverviewView data={data} />
      </div>
    </>
  );
}

export default function OverviewPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <OverviewContent />
    </Suspense>
  );
}
