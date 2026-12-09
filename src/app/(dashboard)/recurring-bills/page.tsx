import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";

export const metadata: Metadata = {
  title: "Recurring Bills | Personal Finance Tracker",
};

export default function RecurringBillsPage() {
  return (
    <>
      <PageHeader title="Recurring Bills" />
      <section className="rounded-xl bg-card p-space-300 md:p-space-400">
        <p className="text-preset-4 text-muted-foreground">
          Monthly recurring bills summary and status tracker (Paid, Upcoming,
          Due Soon) will live here.
        </p>
      </section>
    </>
  );
}
