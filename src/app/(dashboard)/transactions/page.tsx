import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";

export const metadata: Metadata = {
  title: "Transactions | Personal Finance Tracker",
};

export default function TransactionsPage() {
  return (
    <>
      <PageHeader title="Transactions" />
      <section className="rounded-xl bg-card p-space-300 md:p-space-400">
        <p className="text-preset-4 text-muted-foreground">
          Searchable, filterable, sortable, and paginated transactions table
          will live here.
        </p>
      </section>
    </>
  );
}
