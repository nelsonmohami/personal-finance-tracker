import type { TransactionContext } from "@/shared/domain";
import { Pot, type PotRepository } from "@/features/pots/domain";

function clonePot(pot: Pot): Pot {
  return Pot.reconstitute({
    id: pot.id,
    userId: pot.userId,
    name: pot.name,
    target: pot.target,
    total: pot.total,
    theme: pot.theme,
    createdAt: pot.createdAt,
    updatedAt: pot.updatedAt,
  });
}

export class InMemoryPotRepository implements PotRepository {
  private readonly store = new Map<string, Pot>();

  seed(...pots: Pot[]): void {
    for (const pot of pots) {
      this.store.set(pot.id, clonePot(pot));
    }
  }

  clear(): void {
    this.store.clear();
  }

  async findById(
    id: string,
    userId: string,
    _tx?: TransactionContext,
  ): Promise<Pot | null> {
    void _tx;
    const found = this.store.get(id);
    if (!found || found.userId !== userId) {
      return null;
    }
    return clonePot(found);
  }

  async findAllByUserId(
    userId: string,
    _tx?: TransactionContext,
  ): Promise<readonly Pot[]> {
    void _tx;
    return Array.from(this.store.values())
      .filter((pot) => pot.userId === userId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map(clonePot);
  }

  async save(pot: Pot, _tx?: TransactionContext): Promise<void> {
    void _tx;
    this.store.set(pot.id, clonePot(pot));
  }

  async deleteById(
    id: string,
    userId: string,
    _tx?: TransactionContext,
  ): Promise<void> {
    void _tx;
    const found = this.store.get(id);
    if (found && found.userId === userId) {
      this.store.delete(id);
    }
  }
}
