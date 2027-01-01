import { Suspense } from "react";
import type { Metadata } from "next";
import { Currency } from "@/shared/domain";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { Skeleton } from "@/shared/presentation/components/ui/skeleton";
import { getContainer } from "@/infrastructure/container";
import {
  AddTransactionButton,
  ImportStatementButton,
  parseTransactionSearchParams,
  TransactionsLedgerView,
  type RawSearchParams,
} from "@/features/transactions/presentation";

export const metadata: Metadata = {
  title: "Transactions | Personal Finance Tracker",
};

interface TransactionsPageProps {
  searchParams: Promise<RawSearchParams>;
}

function TransactionsLedgerSkeleton() {
  return (
    <>
      <PageHeader title="Transactions" />
      <section
        aria-busy="true"
        aria-label="Loading transactions"
        className="flex flex-col gap-space-300 rounded-xl bg-white p-space-200 md:p-space-300 lg:p-space-400"
      >
      <div className="flex flex-wrap items-center justify-between gap-space-200">
        <Skeleton className="h-[45px] w-full max-w-[380px] rounded-lg" />
        <div className="flex gap-space-200">
          <Skeleton className="h-[45px] w-28 rounded-lg" />
          <Skeleton className="h-[45px] w-40 rounded-lg" />
        </div>
      </div>
      <div className="flex flex-col divide-y divide-grey-100">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center justify-between py-space-200">
            <div className="flex items-center gap-space-200">
              <Skeleton className="size-10 rounded-full" />
              <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </section>
    </>
  );
}

async function TransactionsContent({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const container = getContainer();
  const [session, resolvedSearchParams] = await Promise.all([
    container.sessionService.requireSession(),
    searchParams,
  ]);

  const query = parseTransactionSearchParams(resolvedSearchParams);

  const [data, potsList] = await Promise.all([
    container.listTransactionsUseCase.execute({
      userId: session.userId,
      search: query.search,
      category: query.category,
      sort: query.sort,
      page: query.page,
      month: query.month,
      financialMonthStartDay: session.financialMonthStartDay,
      currencyCode: session.currency,
    }),
    container.listPotsUseCase.execute({
      userId: session.userId,
      currencyCode: session.currency,
    }),
  ]);

  const currencySymbol = Currency.fromCode(data.currencyCode).symbol;
  const potOptions = potsList.pots.map((pot) => ({
    id: pot.id,
    name: pot.name,
  }));

  return (
    <>
      <PageHeader
        title="Transactions"
        action={
          <div className="flex flex-wrap items-center gap-space-150">
            <ImportStatementButton
              currencyCode={data.currencyCode}
              pots={potOptions}
            />
            <AddTransactionButton currencySymbol={currencySymbol} />
          </div>
        }
      />
      <TransactionsLedgerView data={data} />
    </>
  );
}

export default function TransactionsPage({
  searchParams,
}: TransactionsPageProps) {
  return (
    <Suspense fallback={<TransactionsLedgerSkeleton />}>
      <TransactionsContent searchParams={searchParams} />
    </Suspense>
  );
}
