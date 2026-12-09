import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";

export const metadata: Metadata = {
  title: "Pots | Personal Finance Tracker",
};

export default function PotsPage() {
  return (
    <>
      <PageHeader title="Pots" />
      <section className="rounded-xl bg-card p-space-300 md:p-space-400">
        <p className="text-preset-4 text-muted-foreground">
          Savings pots progress cards and deposit/withdrawal controls will live
          here.
        </p>
      </section>
    </>
  );
}
