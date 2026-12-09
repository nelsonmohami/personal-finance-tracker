import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";

export const metadata: Metadata = {
  title: "Budgets | Personal Finance Tracker",
};

export default function BudgetsPage() {
  return (
    <>
      <PageHeader title="Budgets" />
      <section className="rounded-xl bg-card p-space-300 md:p-space-400">
        <p className="text-preset-4 text-muted-foreground">
          Category budget donut chart, spending summaries, and budget management
          cards will live here.
        </p>
      </section>
    </>
  );
}
