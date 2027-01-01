"use client";

import { useMemo, useState } from "react";
import type { ThemeColorHex } from "@/shared/domain";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { Button } from "@/shared/presentation/components/ui/button";
import type { PotDto, PotsListDto } from "@/features/pots/application";
import { DeletePotDialog } from "./delete-pot-dialog";
import { PotCard } from "./pot-card";
import { PotFormDialog } from "./pot-form-dialog";
import { PotMoneyDialog } from "./pot-money-dialog";
import { PotTransferDialog } from "./pot-transfer-dialog";

export interface PotsViewProps {
  readonly data: PotsListDto;
  readonly availableBalanceCents: number;
}

export function PotsView({ data, availableBalanceCents }: PotsViewProps) {
  const [formState, setFormState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    pot: PotDto | null;
  }>({ open: false, mode: "create", pot: null });

  const [moneyState, setMoneyState] = useState<{
    open: boolean;
    mode: "deposit" | "withdraw";
    pot: PotDto | null;
  }>({ open: false, mode: "deposit", pot: null });

  const [deleteTarget, setDeleteTarget] = useState<PotDto | null>(null);
  const [transferSource, setTransferSource] = useState<PotDto | null>(null);

  const usedThemes = useMemo(
    () => new Set<ThemeColorHex>(data.pots.map((pot) => pot.themeHex)),
    [data.pots],
  );

  return (
    <>
      <PageHeader
        title="Pots"
        action={
          <Button
            type="button"
            onClick={() =>
              setFormState({ open: true, mode: "create", pot: null })
            }
            className="h-[53px] rounded-lg bg-grey-900 px-space-200 text-preset-4-bold text-white hover:bg-grey-500 focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
          >
            + Add New Pot
          </Button>
        }
      />

      {data.pots.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-space-200 rounded-xl bg-white px-space-300 py-space-500 text-center">
          <p className="text-preset-3 text-grey-900">No savings pots yet</p>
          <p className="max-w-md text-preset-4 text-grey-500">
            Create your first savings pot to set goals and transfer money from
            your current balance.
          </p>
          <Button
            type="button"
            onClick={() =>
              setFormState({ open: true, mode: "create", pot: null })
            }
            className="h-[45px] rounded-lg bg-grey-900 px-space-250 text-preset-4-bold text-white hover:bg-grey-500"
          >
            + Add New Pot
          </Button>
        </section>
      ) : (
        <section
          aria-label="Savings pots"
          className="grid grid-cols-1 gap-space-300 lg:grid-cols-2"
        >
          {data.pots.map((pot) => (
            <PotCard
              key={pot.id}
              pot={pot}
              onEdit={(target) =>
                setFormState({ open: true, mode: "edit", pot: target })
              }
              onDelete={(target) => setDeleteTarget(target)}
              onDeposit={(target) =>
                setMoneyState({ open: true, mode: "deposit", pot: target })
              }
              onWithdraw={(target) =>
                setMoneyState({ open: true, mode: "withdraw", pot: target })
              }
              onTransfer={
                data.pots.length >= 2
                  ? (target) => setTransferSource(target)
                  : undefined
              }
            />
          ))}
        </section>
      )}

      <PotFormDialog
        open={formState.open}
        onOpenChange={(open) => setFormState((prev) => ({ ...prev, open }))}
        mode={formState.mode}
        pot={formState.pot}
        usedThemes={usedThemes}
        currencySymbol={data.currencySymbol}
      />

      <PotMoneyDialog
        open={moneyState.open}
        onOpenChange={(open) => setMoneyState((prev) => ({ ...prev, open }))}
        mode={moneyState.mode}
        pot={moneyState.pot}
        availableBalanceCents={availableBalanceCents}
        currencyCode={data.currencyCode}
      />

      <PotTransferDialog
        open={Boolean(transferSource)}
        onOpenChange={(open) => {
          if (!open) {
            setTransferSource(null);
          }
        }}
        sourcePot={transferSource}
        allPots={data.pots}
        currencyCode={data.currencyCode}
      />

      <DeletePotDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
        pot={deleteTarget}
      />
    </>
  );
}
