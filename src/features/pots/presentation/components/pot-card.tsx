"use client";

import { MoreHorizontal } from "lucide-react";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/presentation/components/ui/dropdown-menu";
import type { PotDto } from "@/features/pots/application";

export interface PotCardProps {
  readonly pot: PotDto;
  readonly onEdit: (pot: PotDto) => void;
  readonly onDelete: (pot: PotDto) => void;
  readonly onDeposit: (pot: PotDto) => void;
  readonly onWithdraw: (pot: PotDto) => void;
  readonly onTransfer?: (pot: PotDto) => void;
}

export function PotCard({
  pot,
  onEdit,
  onDelete,
  onDeposit,
  onWithdraw,
  onTransfer,
}: PotCardProps) {
  return (
    <article
      aria-label={`${pot.name} savings pot`}
      className="flex flex-col gap-space-400 rounded-xl bg-white p-space-300"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-space-200">
        <div className="flex min-w-0 items-center gap-space-200">
          <span
            className="size-4 shrink-0 rounded-full"
            style={{ backgroundColor: pot.themeHex }}
            aria-hidden="true"
          />
          <h2 className="truncate text-preset-2 text-grey-900">{pot.name}</h2>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${pot.name}`}
              className="text-grey-300 hover:bg-beige-100 hover:text-grey-900 focus-visible:ring-2 focus-visible:ring-grey-900"
            >
              <MoreHorizontal className="size-5" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 bg-white">
            <DropdownMenuItem
              onSelect={() => onEdit(pot)}
              className="cursor-pointer text-preset-4 text-grey-900"
            >
              Edit Pot
            </DropdownMenuItem>
            {onTransfer && pot.totalCents > 0 ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => onTransfer(pot)}
                  className="cursor-pointer text-preset-4 text-grey-900"
                >
                  Transfer to Pot
                </DropdownMenuItem>
              </>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDelete(pot)}
              className="cursor-pointer text-preset-4 text-red focus:text-red"
            >
              Delete Pot
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Progress Section */}
      <div className="flex flex-col gap-space-200">
        <div className="flex items-center justify-between gap-space-200">
          <span className="text-preset-4 text-grey-500">Total Saved</span>
          <span className="text-preset-1 text-grey-900">
            {pot.formattedTotal}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={`${pot.name} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pot.percentage)}
          className="h-2 w-full overflow-hidden rounded-full bg-beige-100"
        >
          <div
            className="h-full rounded-full transition-[width] duration-200"
            style={{
              width: `${pot.percentage}%`,
              backgroundColor: pot.themeHex,
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-space-200">
          <span className="text-preset-5-bold text-grey-500">
            {pot.formattedPercentage}
          </span>
          <span className="text-preset-5 text-grey-500">
            Target of {pot.formattedTarget}
          </span>
        </div>
      </div>

      {/* Transfer Actions */}
      <div className="grid grid-cols-2 gap-space-200">
        <Button
          type="button"
          variant="secondary"
          onClick={() => onDeposit(pot)}
          className="h-[53px] rounded-lg border border-transparent bg-beige-100 text-preset-4-bold text-grey-900 hover:border-beige-500 hover:bg-white focus-visible:ring-2 focus-visible:ring-grey-900"
        >
          + Add Money
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={pot.totalCents === 0}
          onClick={() => onWithdraw(pot)}
          className="h-[53px] rounded-lg border border-transparent bg-beige-100 text-preset-4-bold text-grey-900 hover:border-beige-500 hover:bg-white focus-visible:ring-2 focus-visible:ring-grey-900"
        >
          Withdraw
        </Button>
      </div>
    </article>
  );
}
