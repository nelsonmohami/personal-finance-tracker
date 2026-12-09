import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";

export const metadata: Metadata = {
  title: "Overview | Personal Finance Tracker",
};

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" />
      <section className="rounded-xl bg-card p-space-300 md:p-space-400">
        <p className="text-preset-4 text-muted-foreground">
          Overview dashboard widgets (balance summary, pots, transactions,
          budgets, and recurring bills) will live here.
        </p>
      </section>
    </>
  );
}
