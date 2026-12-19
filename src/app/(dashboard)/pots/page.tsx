import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { Skeleton } from "@/shared/presentation/components/ui/skeleton";
import { getContainer } from "@/infrastructure/container";
import { PotsView } from "@/features/pots/presentation";

export const metadata: Metadata = {
  title: "Pots | Personal Finance Tracker",
};

function PotsSkeleton() {
  return (
    <>
      <PageHeader title="Pots" />
      <section
        aria-busy="true"
        aria-label="Loading savings pots"
        className="grid grid-cols-1 gap-space-300 lg:grid-cols-2"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex flex-col gap-space-400 rounded-xl bg-white p-space-300"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-200">
                <Skeleton className="size-4 rounded-full bg-grey-300/60" />
                <Skeleton className="h-6 w-32 bg-grey-300/60" />
              </div>
              <Skeleton className="size-6 rounded bg-grey-300/50" />
            </div>
            <div className="flex flex-col gap-space-200">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-20 bg-grey-300/50" />
                <Skeleton className="h-8 w-28 bg-grey-300/65" />
              </div>
              <Skeleton className="h-2 w-full rounded-full bg-grey-300/50" />
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-12 bg-grey-300/50" />
                <Skeleton className="h-3.5 w-28 bg-grey-300/50" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-space-200">
              <Skeleton className="h-[53px] rounded-lg bg-grey-300/50" />
              <Skeleton className="h-[53px] rounded-lg bg-grey-300/50" />
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

async function PotsContent() {
  const container = getContainer();
  const session = await container.sessionService.requireSession();

  const [potsData, balance] = await Promise.all([
    container.listPotsUseCase.execute({
      userId: session.userId,
      currencyCode: session.currency,
    }),
    container.getAccountBalanceUseCase
      .execute(session.userId)
      .catch(() => null),
  ]);

  return (
    <PotsView
      data={potsData}
      availableBalanceCents={balance?.currentCents ?? 0}
    />
  );
}

export default function PotsPage() {
  return (
    <Suspense fallback={<PotsSkeleton />}>
      <PotsContent />
    </Suspense>
  );
}
