import type { TransactionContext } from "@/shared/domain";
import type { Pot } from "../entities/pot";

export interface PotRepository {
  findById(
    id: string,
    userId: string,
    tx?: TransactionContext,
  ): Promise<Pot | null>;
  findAllByUserId(
    userId: string,
    tx?: TransactionContext,
  ): Promise<readonly Pot[]>;
  save(pot: Pot, tx?: TransactionContext): Promise<void>;
  deleteById(
    id: string,
    userId: string,
    tx?: TransactionContext,
  ): Promise<void>;
}
