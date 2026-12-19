import { and, asc, eq } from "drizzle-orm";
import type { TransactionContext } from "@/shared/domain";
import type { Database } from "@/infrastructure/db/client";
import { pots } from "@/infrastructure/db/schema";
import { resolveDbClient } from "@/infrastructure/db/unit-of-work";
import type { Pot, PotRepository } from "@/features/pots/domain";
import { PotMapper } from "./mappers/pot.mapper";

export class DrizzlePotRepository implements PotRepository {
  constructor(private readonly db: Database) {}

  async findById(
    id: string,
    userId: string,
    tx?: TransactionContext,
  ): Promise<Pot | null> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(pots)
      .where(and(eq(pots.id, id), eq(pots.userId, userId)))
      .limit(1);

    const row = rows[0];
    return row ? PotMapper.toDomain(row) : null;
  }

  async findAllByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<readonly Pot[]> {
    const executor = resolveDbClient(this.db, tx);

    const rows = await executor
      .select()
      .from(pots)
      .where(eq(pots.userId, userId))
      .orderBy(asc(pots.createdAt), asc(pots.id));

    return rows.map(PotMapper.toDomain);
  }

  async save(pot: Pot, tx?: TransactionContext): Promise<void> {
    const executor = resolveDbClient(this.db, tx);
    const persistence = PotMapper.toPersistence(pot);

    await executor
      .insert(pots)
      .values(persistence)
      .onConflictDoUpdate({
        target: pots.id,
        set: {
          name: persistence.name,
          targetCents: persistence.targetCents,
          totalCents: persistence.totalCents,
          theme: persistence.theme,
          updatedAt: persistence.updatedAt,
        },
      });
  }

  async deleteById(
    id: string,
    userId: string,
    tx?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDbClient(this.db, tx);

    await executor
      .delete(pots)
      .where(and(eq(pots.id, id), eq(pots.userId, userId)));
  }
}
