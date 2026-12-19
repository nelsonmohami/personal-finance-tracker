import { Money, ThemeColor } from "@/shared/domain";
import type { pots } from "@/infrastructure/db/schema";
import { Pot } from "@/features/pots/domain";

export type PotRow = typeof pots.$inferSelect;
export type NewPotRow = typeof pots.$inferInsert;

export const PotMapper = Object.freeze({
  toDomain(row: PotRow): Pot {
    return Pot.reconstitute({
      id: row.id,
      userId: row.userId,
      name: row.name,
      target: Money.fromCents(row.targetCents),
      total: Money.fromCents(row.totalCents),
      theme: ThemeColor.fromHex(row.theme),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  },

  toPersistence(pot: Pot): NewPotRow {
    return {
      id: pot.id,
      userId: pot.userId,
      name: pot.name,
      targetCents: pot.target.cents,
      totalCents: pot.total.cents,
      theme: pot.theme.hex,
      createdAt: pot.createdAt,
      updatedAt: pot.updatedAt,
    };
  },
});
