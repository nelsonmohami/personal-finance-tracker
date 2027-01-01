import {
  Pagination,
  type Currency,
  type TransactionCategory,
  type TransactionContext,
} from "@/shared/domain";
import {
  Transaction,
  type TransactionListQuery,
  type TransactionPageResult,
  type TransactionRepository,
  type TransactionSort,
} from "@/features/transactions/domain";

function cloneTransaction(tx: Transaction): Transaction {
  return Transaction.reconstitute({
    id: tx.id,
    userId: tx.userId,
    avatar: tx.avatar,
    name: tx.name,
    category: tx.category,
    date: tx.date,
    amount: tx.amount,
    recurring: tx.recurring,
    source: tx.source,
    externalId: tx.externalId,
    createdAt: tx.createdAt,
  });
}

function formatUngroupedAmount(cents: number): string {
  const absCents = Math.abs(cents);
  const whole = Math.trunc(absCents / 100);
  const fraction = String(absCents % 100).padStart(2, "0");
  const sign = cents < 0 ? "-" : cents > 0 ? "+" : "";
  return `${sign}${whole}.${fraction}`;
}

function matchesSearch(
  tx: Transaction,
  searchTerm: string,
  currency: Currency,
): boolean {
  const needle = searchTerm.trim().toLowerCase();
  if (needle.length === 0) {
    return true;
  }

  if (tx.name.toLowerCase().includes(needle)) {
    return true;
  }

  const formattedWithSymbol = tx.amount
    .format(currency, { showSign: true })
    .toLowerCase();
  if (formattedWithSymbol.includes(needle)) {
    return true;
  }

  const ungrouped = formatUngroupedAmount(tx.amount.cents).toLowerCase();
  return ungrouped.includes(needle);
}

function compareByTieBreaker(a: Transaction, b: Transaction): number {
  const dateDiff = b.date.getTime() - a.date.getTime();
  if (dateDiff !== 0) {
    return dateDiff;
  }
  const createdDiff = b.createdAt.getTime() - a.createdAt.getTime();
  if (createdDiff !== 0) {
    return createdDiff;
  }
  return a.id.localeCompare(b.id);
}

function compareTransactions(
  a: Transaction,
  b: Transaction,
  sort: TransactionSort,
): number {
  switch (sort.value) {
    case "latest": {
      const diff = b.date.getTime() - a.date.getTime();
      if (diff !== 0) {
        return diff;
      }
      const createdDiff = b.createdAt.getTime() - a.createdAt.getTime();
      return createdDiff !== 0 ? createdDiff : a.id.localeCompare(b.id);
    }
    case "oldest": {
      const diff = a.date.getTime() - b.date.getTime();
      if (diff !== 0) {
        return diff;
      }
      const createdDiff = a.createdAt.getTime() - b.createdAt.getTime();
      return createdDiff !== 0 ? createdDiff : a.id.localeCompare(b.id);
    }
    case "atoz": {
      const diff = a.name.localeCompare(b.name, undefined, {
        sensitivity: "base",
      });
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
    case "ztoa": {
      const diff = b.name.localeCompare(a.name, undefined, {
        sensitivity: "base",
      });
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
    case "highest": {
      const diff = b.amount.cents - a.amount.cents;
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
    case "lowest": {
      const diff = a.amount.cents - b.amount.cents;
      return diff !== 0 ? diff : compareByTieBreaker(a, b);
    }
  }
}

export class InMemoryTransactionRepository implements TransactionRepository {
  private readonly items: Transaction[] = [];

  seed(...transactions: Transaction[]): void {
    for (const tx of transactions) {
      this.items.push(cloneTransaction(tx));
    }
  }

  clear(): void {
    this.items.length = 0;
  }

  async findById(
    id: string,
    userId: string,
    _tx?: TransactionContext,
  ): Promise<Transaction | null> {
    void _tx;
    const found = this.items.find((tx) => tx.id === id && tx.userId === userId);
    return found ? cloneTransaction(found) : null;
  }

  async save(transaction: Transaction, _tx?: TransactionContext): Promise<void> {
    void _tx;
    const index = this.items.findIndex(
      (tx) => tx.id === transaction.id && tx.userId === transaction.userId,
    );
    const cloned = cloneTransaction(transaction);
    if (index >= 0) {
      this.items[index] = cloned;
    } else {
      this.items.push(cloned);
    }
  }

  async saveMany(
    transactionsToSave: readonly Transaction[],
    _tx?: TransactionContext,
  ): Promise<void> {
    void _tx;
    for (const tx of transactionsToSave) {
      if (
        tx.externalId !== null &&
        this.items.some(
          (existing) =>
            existing.userId === tx.userId &&
            existing.externalId === tx.externalId,
        )
      ) {
        continue;
      }
      await this.save(tx);
    }
  }

  async findExistingExternalIds(
    userId: string,
    externalIds: readonly string[],
    _tx?: TransactionContext,
  ): Promise<ReadonlySet<string>> {
    void _tx;
    if (externalIds.length === 0) {
      return new Set();
    }
    const requested = new Set(externalIds);
    const existing = new Set<string>();
    for (const tx of this.items) {
      if (
        tx.userId === userId &&
        tx.externalId !== null &&
        requested.has(tx.externalId)
      ) {
        existing.add(tx.externalId);
      }
    }
    return existing;
  }

  async delete(
    id: string,
    userId: string,
    _tx?: TransactionContext,
  ): Promise<void> {
    void _tx;
    const index = this.items.findIndex(
      (tx) => tx.id === id && tx.userId === userId,
    );
    if (index >= 0) {
      this.items.splice(index, 1);
    }
  }

  async findPaginated(
    query: TransactionListQuery,
    _tx?: TransactionContext,
  ): Promise<TransactionPageResult> {
    void _tx;

    const filtered = this.items.filter((tx) => {
      if (tx.userId !== query.userId) {
        return false;
      }
      if (query.category && !tx.category.equals(query.category)) {
        return false;
      }
      if (query.dateRange) {
        const ts = tx.date.getTime();
        if (
          ts < query.dateRange.start.getTime() ||
          ts >= query.dateRange.endExclusive.getTime()
        ) {
          return false;
        }
      }
      if (query.search && !matchesSearch(tx, query.search, query.currency)) {
        return false;
      }
      return true;
    });

    const totalItems = filtered.length;
    const pagination = Pagination.create({
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
    });

    if (totalItems === 0) {
      return {
        items: [],
        totalItems: 0,
        pagination,
      };
    }

    const sorted = [...filtered].sort((a, b) =>
      compareTransactions(a, b, query.sort),
    );
    const slice = sorted
      .slice(pagination.offset, pagination.offset + pagination.pageSize)
      .map(cloneTransaction);

    return {
      items: slice,
      totalItems,
      pagination,
    };
  }

  async findRecurringByUserId(
    userId: string,
    _tx?: TransactionContext,
  ): Promise<readonly Transaction[]> {
    void _tx;

    return this.items
      .filter((tx) => tx.userId === userId && tx.recurring)
      .sort(compareByTieBreaker)
      .map(cloneTransaction);
  }

  async findLatestTransactionDate(
    userId: string,
    _tx?: TransactionContext,
  ): Promise<Date | null> {
    void _tx;

    let latest: Date | null = null;
    for (const tx of this.items) {
      if (tx.userId !== userId) {
        continue;
      }
      if (!latest || tx.date.getTime() > latest.getTime()) {
        latest = tx.date;
      }
    }

    return latest ? new Date(latest.getTime()) : null;
  }

  async findByUserIdAndCategories(
    userId: string,
    categories: readonly TransactionCategory[],
    _tx?: TransactionContext,
  ): Promise<readonly Transaction[]> {
    void _tx;

    if (categories.length === 0) {
      return [];
    }

    const allowed = new Set(categories.map((category) => category.value));

    return this.items
      .filter((tx) => tx.userId === userId && allowed.has(tx.category.value))
      .sort(compareByTieBreaker)
      .map(cloneTransaction);
  }

  async findByUserIdAndDateRange(
    userId: string,
    start: Date,
    endExclusive: Date,
    _tx?: TransactionContext,
  ): Promise<readonly Transaction[]> {
    void _tx;
    const startTs = start.getTime();
    const endTs = endExclusive.getTime();

    return this.items
      .filter(
        (tx) =>
          tx.userId === userId &&
          tx.date.getTime() >= startTs &&
          tx.date.getTime() < endTs,
      )
      .sort(compareByTieBreaker)
      .map(cloneTransaction);
  }
}
