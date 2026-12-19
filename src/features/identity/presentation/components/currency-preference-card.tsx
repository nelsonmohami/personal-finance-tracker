"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Currency } from "@/shared/domain";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/presentation/components/ui/select";
import { toast } from "@/shared/presentation/components/ui/sonner";
import type { UserProfileDto } from "@/features/identity/application";
import { updateCurrencyAction } from "../actions/profile.actions";

export interface CurrencyPreferenceCardProps {
  readonly profile: UserProfileDto;
}

export function CurrencyPreferenceCard({
  profile,
}: CurrencyPreferenceCardProps) {
  const [currency, setCurrency] = useState<string>(profile.currency);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { start, done } = useNavigationProgress();

  const isDirty = currency !== profile.currency;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    start();
    startTransition(async () => {
      try {
        const result = await updateCurrencyAction({ currency });
        if (!result.ok) {
          const message =
            result.error ??
            result.fieldErrors?.currency ??
            "Could not update currency.";
          setError(message);
          toast.error(message);
          return;
        }
        toast.success(`Display currency updated to ${currency}.`);
        router.refresh();
      } catch {
        const fallback = "Something went wrong. Please try again.";
        setError(fallback);
        toast.error(fallback);
      } finally {
        done();
      }
    });
  }

  return (
    <section
      aria-labelledby="currency-preference-heading"
      className="flex flex-col gap-space-300 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      <div className="flex flex-col gap-space-50">
        <h2
          id="currency-preference-heading"
          className="text-preset-2 text-grey-900"
        >
          Display Currency
        </h2>
        <p className="text-preset-4 text-grey-500">
          Choose the currency symbol displayed across balances, budgets, pots,
          transactions, and forms. Switching currency updates formatting only
          and does not perform FX conversion.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-space-200 sm:flex-row sm:items-end"
      >
        <div className="flex flex-1 flex-col gap-space-50">
          <label
            htmlFor="profile-currency-select"
            className="text-preset-5-bold text-grey-500"
          >
            Preferred Currency
          </label>
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger id="profile-currency-select" className="w-full">
              <SelectValue placeholder="Select currency" />
            </SelectTrigger>
            <SelectContent>
              {Currency.all().map((item) => (
                <SelectItem key={item.code} value={item.code}>
                  {item.code} ({item.symbol}) — {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <button
          type="submit"
          disabled={isPending || !isDirty}
          className="inline-flex h-[45px] shrink-0 items-center justify-center rounded-lg bg-grey-900 px-space-300 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Update Currency"}
        </button>
      </form>

      {error ? (
        <p role="alert" className="text-preset-5 text-red">
          {error}
        </p>
      ) : null}
    </section>
  );
}
