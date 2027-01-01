"use client";

import { useState, useTransition } from "react";
import { ArrowRight } from "lucide-react";
import { Currency, Money } from "@/shared/domain";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { Input } from "@/shared/presentation/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/presentation/components/ui/select";
import { toast } from "@/shared/presentation/components/ui/sonner";
import type { PotDto } from "@/features/pots/application";
import { transferBetweenPotsAction } from "../actions/pot.actions";

export interface PotTransferDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly sourcePot: PotDto | null;
  readonly allPots: readonly PotDto[];
  readonly currencyCode: string;
}

export function PotTransferDialog({
  open,
  onOpenChange,
  sourcePot,
  allPots,
  currencyCode,
}: PotTransferDialogProps) {
  const destinationOptions = allPots.filter((p) => p.id !== sourcePot?.id);
  const [destinationPotId, setDestinationPotId] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const currency = Currency.fromCode(currencyCode);
  const effectiveDestinationId =
    destinationPotId && destinationOptions.some((p) => p.id === destinationPotId)
      ? destinationPotId
      : (destinationOptions[0]?.id ?? "");
  const destinationPot =
    destinationOptions.find((p) => p.id === effectiveDestinationId) ?? null;

  const parsedAmountCents = (() => {
    const trimmed = amount.trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) {
      return 0;
    }
    const val = Number.parseFloat(trimmed);
    return Number.isFinite(val) && val > 0 ? Math.round(val * 100) : 0;
  })();

  const projectedSourceCents = sourcePot
    ? Math.max(0, sourcePot.totalCents - parsedAmountCents)
    : 0;
  const projectedDestCents = destinationPot
    ? destinationPot.totalCents + parsedAmountCents
    : 0;

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setAmount("");
      setFieldErrors({});
      setFormError(null);
    }
    onOpenChange(nextOpen);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sourcePot || !effectiveDestinationId) {
      return;
    }
    setFieldErrors({});
    setFormError(null);

    startTransition(async () => {
      const result = await transferBetweenPotsAction(sourcePot.id, {
        destinationPotId: effectiveDestinationId,
        amount,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors({ ...result.fieldErrors });
        }
        if (result.error) {
          setFormError(result.error);
        }
        return;
      }

      toast.success(
        `Transferred ${Money.fromCents(parsedAmountCents).format(currency)} from ${sourcePot.name} to ${destinationPot?.name ?? "destination pot"}.`,
      );
      handleOpenChange(false);
    });
  }

  if (!sourcePot) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            Transfer from &lsquo;{sourcePot.name}&rsquo;
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            Move funds directly to another savings pot. Your current balance
            stays unchanged and a Pots transaction will be recorded in your
            ledger.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-space-250 pt-space-100"
        >
          {/* Projected balances preview */}
          {destinationPot ? (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-space-150 rounded-lg bg-beige-100 p-space-200">
              <div className="flex flex-col gap-0.5">
                <span className="truncate text-preset-5 text-grey-500">
                  {sourcePot.name}
                </span>
                <span className="text-preset-3 text-grey-900 tabular-nums">
                  {Money.fromCents(projectedSourceCents).format(currency)}
                </span>
              </div>
              <ArrowRight
                className="size-4 shrink-0 text-grey-500"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5 text-right">
                <span className="truncate text-preset-5 text-grey-500">
                  {destinationPot.name}
                </span>
                <span className="text-preset-3 text-green tabular-nums">
                  {Money.fromCents(projectedDestCents).format(currency)}
                </span>
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="pot-transfer-destination"
              className="text-preset-5-bold text-grey-500"
            >
              Destination Pot
            </label>
            <Select
              value={effectiveDestinationId}
              onValueChange={setDestinationPotId}
            >
              <SelectTrigger id="pot-transfer-destination" className="w-full">
                <SelectValue placeholder="Choose destination pot" />
              </SelectTrigger>
              <SelectContent>
                {destinationOptions.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} ({item.formattedTotal})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.destinationPotId ? (
              <p role="alert" className="text-preset-5 text-red">
                {fieldErrors.destinationPotId}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-space-50">
            <div className="flex items-center justify-between">
              <label
                htmlFor="pot-transfer-amount"
                className="text-preset-5-bold text-grey-500"
              >
                Amount to Transfer
              </label>
              <span className="text-preset-5 text-grey-500">
                Available: {sourcePot.formattedTotal}
              </span>
            </div>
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
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="h-[45px] pl-space-400"
              />
            </div>
            {fieldErrors.amount ? (
              <p role="alert" className="text-preset-5 text-red">
                {fieldErrors.amount}
              </p>
            ) : null}
          </div>

          {formError ? (
            <p role="alert" className="text-preset-5 text-red">
              {formError}
            </p>
          ) : null}

          <Button
            type="submit"
            disabled={isPending || !effectiveDestinationId}
            className="h-[53px] w-full rounded-lg bg-grey-900 text-preset-4-bold text-white hover:bg-grey-500"
          >
            {isPending ? "Transferring..." : "Confirm Transfer"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
