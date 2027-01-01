import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { Skeleton } from "@/shared/presentation/components/ui/skeleton";
import { getContainer } from "@/infrastructure/container";
import {
  parseRecurringBillsSearchParams,
  RecurringBillsView,
  type RawRecurringBillsSearchParams,
} from "@/features/recurring-bills/presentation";

export const metadata: Metadata = {
  title: "Recurring Bills | Personal Finance Tracker",
};

interface RecurringBillsPageProps {
  searchParams: Promise<RawRecurringBillsSearchParams>;
}

function RecurringBillsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading recurring bills"
      className="flex flex-col gap-space-300 lg:flex-row lg:items-start"
    >
      <div className="flex flex-col gap-space-150 md:grid md:grid-cols-2 md:gap-space-300 lg:flex lg:w-[337px] lg:shrink-0 lg:flex-col lg:gap-space-300">
        <div className="flex h-[190px] items-center gap-space-250 rounded-xl bg-grey-900/85 p-space-300 md:flex-col md:items-start md:justify-between md:gap-space-400">
          <Skeleton className="size-10 shrink-0 rounded-lg bg-white/20" />
          <div className="flex flex-col gap-space-150">
            <Skeleton className="h-4 w-20 bg-white/20" />
            <Skeleton className="h-9 w-36 bg-white/25" />
          </div>
        </div>
        <div className="flex h-[204px] flex-col justify-between rounded-xl bg-white p-space-250">
          <Skeleton className="h-5 w-24 bg-grey-300/60" />
          <div className="flex flex-col divide-y divide-grey-100">
            {Array.from({ length: 3 }, (_, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-space-150 first:pt-0 last:pb-0"
              >
                <Skeleton className="h-3.5 w-24 bg-grey-300/55" />
                <Skeleton className="h-3.5 w-20 bg-grey-300/65" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <section className="flex min-w-0 flex-1 flex-col gap-space-300 rounded-xl bg-white p-space-200 md:p-space-300 lg:p-space-400">
        <div className="flex items-center justify-between gap-space-200">
          <Skeleton className="h-[45px] w-full max-w-[340px] rounded-lg bg-grey-300/50" />
          <Skeleton className="h-[45px] w-28 rounded-lg bg-grey-300/50" />
        </div>
        <div className="flex flex-col divide-y divide-grey-100">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="flex items-center justify-between py-space-250"
            >
              <div className="flex items-center gap-space-200">
                <Skeleton className="size-8 rounded-full bg-grey-300/55" />
                <Skeleton className="h-4 w-40 bg-grey-300/55" />
              </div>
              <Skeleton className="h-4 w-20 bg-grey-300/55" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

async function RecurringBillsContent({
  searchParams,
}: {
  searchParams: Promise<RawRecurringBillsSearchParams>;
}) {
  const container = getContainer();
  const [session, resolvedSearchParams] = await Promise.all([
    container.sessionService.requireSession(),
    searchParams,
  ]);

  const query = parseRecurringBillsSearchParams(resolvedSearchParams);

  const data = await container.listRecurringBillsUseCase.execute({
    userId: session.userId,
    search: query.search,
    sort: query.sort,
    month: query.month,
    financialMonthStartDay: session.financialMonthStartDay,
    currencyCode: session.currency,
  });

  return <RecurringBillsView data={data} />;
}

export default function RecurringBillsPage({
  searchParams,
}: RecurringBillsPageProps) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Recurring Bills" />
          <RecurringBillsSkeleton />
        </>
      }
    >
      <RecurringBillsContent searchParams={searchParams} />
    </Suspense>
  );
}
