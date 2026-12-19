"use client";

import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Currency,
  Money,
  ThemeColor,
  type CurrencyCode,
} from "@/shared/domain";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { Input } from "@/shared/presentation/components/ui/input";
import { toast } from "@/shared/presentation/components/ui/sonner";
import { cn } from "@/shared/presentation/lib/utils";
import { Pot } from "@/features/pots/domain";
import type { PotDto } from "@/features/pots/application";
import {
  depositToPotAction,
  withdrawFromPotAction,
} from "../actions/pot.actions";
import { potMoneySchema, type PotMoneyValues } from "../schemas/pot.schema";

export interface PotMoneyDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly mode: "deposit" | "withdraw";
  readonly pot: PotDto | null;
  readonly availableBalanceCents: number;
  readonly currencyCode: CurrencyCode;
}

function parsePreviewMoney(raw: string): Money {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return Money.zero();
  }
  try {
    return Money.fromDecimal(trimmed);
  } catch {
    return Money.zero();
  }
}

export function PotMoneyDialog({
  open,
  onOpenChange,
  mode,
  pot,
  availableBalanceCents,
  currencyCode,
}: PotMoneyDialogProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    setError,
    reset,
    formState: { errors },
  } = useForm<PotMoneyValues>({
    resolver: zodResolver(potMoneySchema),
    defaultValues: { amount: "" },
  });

  const watchedAmount = useWatch({ control, name: "amount" }) ?? "";

  if (!pot) {
    return null;
  }

  const currency = Currency.fromCode(currencyCode);
  const domainPot = Pot.reconstitute({
    id: pot.id,
    userId: "preview",
    name: pot.name,
    target: Money.fromCents(pot.targetCents),
    total: Money.fromCents(pot.totalCents),
    theme: ThemeColor.fromHex(pot.themeHex),
    createdAt: new Date(pot.createdAtIso),
    updatedAt: new Date(pot.updatedAtIso),
  });

  const parsedMoney = parsePreviewMoney(watchedAmount);
  const preview = domainPot.previewProgress(mode, parsedMoney);
  const formattedProjected = preview.projectedTotal.format(currency);
  const formattedAvailableBalance = Money.fromCents(
    availableBalanceCents,
  ).format(currency);

  const isDeposit = mode === "deposit";

  const onSubmit = (values: PotMoneyValues) => {
    setFormError(null);
    startTransition(async () => {
      const result = isDeposit
        ? await depositToPotAction(pot.id, values)
        : await withdrawFromPotAction(pot.id, values);

      if (result.ok) {
        const formattedAmount = parsePreviewMoney(values.amount).format(
          currency,
        );
        toast.success(
          isDeposit
            ? `Added ${formattedAmount} to "${pot.name}".`
            : `Withdrew ${formattedAmount} from "${pot.name}".`,
        );
        reset({ amount: "" });
        onOpenChange(false);
        return;
      }

      if (result.fieldErrors?.amount) {
        setError("amount", { message: result.fieldErrors.amount });
      }
      if (result.error) {
        setFormError(result.error);
      }
      toast.error(
        result.fieldErrors?.amount ??
          result.error ??
          "Could not complete transfer.",
      );
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          reset({ amount: "" });
          setFormError(null);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            {isDeposit ? `Add to '${pot.name}'` : `Withdraw from '${pot.name}'`}
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            {isDeposit
              ? `Add money to your pot to keep it separate from your main balance (available: ${formattedAvailableBalance}).`
              : `Withdraw from your pot to put money back in your main balance (in pot: ${pot.formattedTotal}).`}
          </DialogDescription>
        </DialogHeader>

        {/* Live Progress Preview */}
        <div className="flex flex-col gap-space-200 py-space-100">
          <div className="flex items-center justify-between gap-space-200">
            <span className="text-preset-4 text-grey-500">New Amount</span>
            <span className="text-preset-1 text-grey-900">
              {formattedProjected}
            </span>
          </div>

          {/* Two-tone progress bar */}
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-beige-100">
            <div
              className="h-full bg-grey-900 transition-[width] duration-150"
              style={{ width: `${preview.basePercentage}%` }}
            />
            {preview.deltaPercentage > 0 && (
              <div
                className={cn(
                  "h-full border-l-2 border-white transition-[width] duration-150",
                  isDeposit ? "bg-green" : "bg-red",
                )}
                style={{ width: `${preview.deltaPercentage}%` }}
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-space-200">
            <span
              className={cn(
                "text-preset-5-bold",
                preview.deltaPercentage > 0
                  ? isDeposit
                    ? "text-green"
                    : "text-red"
                  : "text-grey-500",
              )}
            >
              {preview.projectedPercentage.toFixed(2)}%
            </span>
            <span className="text-preset-5 text-grey-500">
              Target of {pot.formattedTarget}
            </span>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red/30 bg-red/10 px-space-200 py-space-150 text-preset-4 text-red"
          >
            {formError}
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-space-250"
        >
          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="pot-transfer-amount"
              className="text-preset-5-bold text-grey-500"
            >
              {isDeposit ? "Amount to Add" : "Amount to Withdraw"}
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-space-200 top-1/2 -translate-y-1/2 text-preset-4 text-beige-500"
              >
                {currency.symbol}
              </span>
              <Input
                id="pot-transfer-amount"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 100.00"
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={
                  errors.amount ? "pot-transfer-amount-error" : undefined
                }
                disabled={isPending}
                {...register("amount")}
                className="h-[45px] border-beige-500 bg-white pl-9 pr-space-200 text-preset-4 text-grey-900"
              />
            </div>
            {errors.amount && (
              <p
                id="pot-transfer-amount-error"
                role="alert"
                className="text-preset-5 text-red"
              >
                {errors.amount.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="h-[53px] w-full rounded-lg bg-grey-900 text-preset-4-bold text-white hover:bg-grey-500 focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
          >
            {isPending
              ? isDeposit
                ? "Adding..."
                : "Withdrawing..."
              : isDeposit
                ? "Confirm Addition"
                : "Confirm Withdrawal"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
