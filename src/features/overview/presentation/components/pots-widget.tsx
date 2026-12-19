import Link from "next/link";
import { ChevronRight, PiggyBank } from "lucide-react";
import type { OverviewPotsDto } from "@/features/overview/application";

export interface PotsWidgetProps {
  readonly pots: OverviewPotsDto;
}

export function PotsWidget({ pots }: PotsWidgetProps) {
  return (
    <section
      aria-labelledby="overview-pots-heading"
      className="flex flex-col gap-space-250 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      <div className="flex items-center justify-between gap-space-200">
        <h2
          id="overview-pots-heading"
          className="text-preset-2 text-grey-900"
        >
          Pots
        </h2>
        <Link
          href="/pots"
          className="inline-flex items-center gap-space-150 text-preset-4 text-grey-500 transition-colors hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:rounded"
        >
          <span>See Details</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-space-250 md:grid-cols-[247px_1fr]">
        {/* Total Saved Card */}
        <div className="flex items-center gap-space-200 rounded-xl bg-beige-100 p-space-200">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg text-green">
            <PiggyBank className="size-8" aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-col gap-space-100">
            <span className="text-preset-4 text-grey-500">Total Saved</span>
            <span className="truncate text-preset-1 text-grey-900 tabular-nums">
              {pots.formattedTotalSaved}
            </span>
          </div>
        </div>

        {/* Top 4 Pots */}
        {pots.topPots.length === 0 ? (
          <div className="flex items-center rounded-xl bg-beige-100/50 p-space-200">
            <p className="text-preset-4 text-grey-500">
              No savings pots yet. Create one to start setting aside money for
              your goals.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-space-200">
            {pots.topPots.map((pot) => (
              <li
                key={pot.id}
                className="flex min-w-0 items-center gap-space-200"
              >
                <span
                  className="h-11 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: pot.themeHex }}
                  aria-hidden="true"
                />
                <div className="flex min-w-0 flex-col gap-space-50">
                  <span className="truncate text-preset-5 text-grey-500">
                    {pot.name}
                  </span>
                  <span className="truncate text-preset-4-bold text-grey-900 tabular-nums">
                    {pot.formattedTotal}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
