import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { Skeleton } from "@/shared/presentation/components/ui/skeleton";
import { getContainer } from "@/infrastructure/container";
import { BudgetsView } from "@/features/budgets/presentation";

export const metadata: Metadata = {
  title: "Budgets | Personal Finance Tracker",
};

function BudgetsSkeleton() {
  return (
    <>
      <PageHeader title="Budgets" />
      <div
        aria-busy="true"
        aria-label="Loading budgets"
        className="grid grid-cols-1 items-start gap-space-300 xl:grid-cols-[428px_1fr]"
      >
        <div className="flex flex-col gap-space-400 rounded-xl bg-white p-space-300 md:flex-row md:items-center md:p-space-400 xl:flex-col xl:items-stretch">
          <div className="flex items-center justify-center py-space-100 md:w-1/2 xl:w-full">
            <Skeleton className="size-[240px] rounded-full bg-grey-300/50" />
          </div>
          <div className="flex flex-1 flex-col gap-space-250">
            <Skeleton className="h-6 w-40 bg-grey-300/60" />
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-space-200"
              >
                <Skeleton className="h-5 w-28 bg-grey-300/50" />
                <Skeleton className="h-5 w-24 bg-grey-300/60" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-space-300">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="flex flex-col gap-space-250 rounded-xl bg-white p-space-300 md:p-space-400"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-200">
                  <Skeleton className="size-4 rounded-full bg-grey-300/60" />
                  <Skeleton className="h-6 w-32 bg-grey-300/60" />
                </div>
                <Skeleton className="size-6 rounded bg-grey-300/50" />
              </div>
              <Skeleton className="h-4 w-36 bg-grey-300/50" />
              <Skeleton className="h-8 w-full rounded bg-grey-300/50" />
              <div className="grid grid-cols-2 gap-space-200">
                <Skeleton className="h-11 w-28 bg-grey-300/50" />
                <Skeleton className="h-11 w-28 bg-grey-300/50" />
              </div>
              <Skeleton className="h-40 w-full rounded-xl bg-grey-300/40" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

interface BudgetsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function pickFirst(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function BudgetsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const container = getContainer();
  const [session, resolvedSearchParams] = await Promise.all([
    container.sessionService.requireSession(),
    searchParams,
  ]);

  const data = await container.getBudgetsSummaryUseCase.execute({
    userId: session.userId,
    currencyCode: session.currency,
    month: pickFirst(resolvedSearchParams.month),
    financialMonthStartDay: session.financialMonthStartDay,
  });

  return <BudgetsView data={data} />;
}

export default function BudgetsPage({ searchParams }: BudgetsPageProps) {
  return (
    <Suspense fallback={<BudgetsSkeleton />}>
      <BudgetsContent searchParams={searchParams} />
    </Suspense>
  );
}
