import { randomUUID } from "node:crypto";
import {
  Money,
  NotFoundError,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import type { Clock, UnitOfWork } from "@/shared/application/ports";
import type { AccountBalanceRepository } from "@/features/balance/domain";
import type { PotRepository } from "@/features/pots/domain";
import {
  computeStatementFingerprint,
  normalizeDescriptionForFingerprint,
  Transaction,
  type TransactionRepository,
} from "@/features/transactions/domain";
import type {
  ImportTransactionsInput,
  ImportTransactionsResultDto,
} from "../dtos/statement-import.dto";
import { parseTransactionDate } from "./create-transaction.use-case";
import { MAX_STATEMENT_IMPORT_ROWS } from "./parse-pdf-statement.use-case";

export class ImportTransactionsUseCase {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly accountBalanceRepository: AccountBalanceRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly potRepository?: PotRepository,
  ) {}

  async execute(
    input: ImportTransactionsInput,
  ): Promise<ImportTransactionsResultDto> {
    if (input.rows.length === 0) {
      throw new ValidationError("Select at least one transaction to import.", {
        rows: "Select at least one transaction.",
      });
    }

    if (input.rows.length > MAX_STATEMENT_IMPORT_ROWS) {
      throw new ValidationError(
        `Cannot import more than ${MAX_STATEMENT_IMPORT_ROWS} transactions at once.`,
        {
          rows: `Maximum ${MAX_STATEMENT_IMPORT_ROWS} rows per import.`,
        },
      );
    }

    if (
      input.balanceMode === "set_statement_balance" &&
      (input.statementBalanceCents === null ||
        input.statementBalanceCents === undefined ||
        !Number.isInteger(input.statementBalanceCents) ||
        input.statementBalanceCents < 0)
    ) {
      throw new ValidationError(
        "A valid non-negative statement balance is required for this balance mode.",
        {
          statementBalanceCents: "Statement balance must be 0 or greater.",
        },
      );
    }

    const now = this.clock.now();
    const occurrenceCounts = new Map<string, number>();
    const candidates: Array<{
      readonly transaction: Transaction;
      readonly dateYmd: string;
      readonly potId: string | null;
    }> = [];

    for (let index = 0; index < input.rows.length; index += 1) {
      const row = input.rows[index]!;
      const trimmedName = row.name.trim().slice(0, 80);
      if (trimmedName.length === 0) {
        throw new ValidationError(`Row ${index + 1} is missing a description.`);
      }
      if (!Number.isInteger(row.amountCents) || row.amountCents === 0) {
        throw new ValidationError(
          `Row ${index + 1} must have a non-zero integer amount.`,
        );
      }

      const date = parseTransactionDate(row.dateYmd);
      const dateYmd = date.toISOString().slice(0, 10);
      const category = TransactionCategory.create(row.category);

      if (category.value === "Pots" && row.potSyncConfirmed !== true) {
        throw new ValidationError(
          `Row ${index + 1} ("${trimmedName}") is categorized as Pots and must be explicitly confirmed before importing.`,
          { rows: "Confirm or decline all Pots transactions before importing." },
        );
      }

      const baseKey = `${dateYmd}|${normalizeDescriptionForFingerprint(trimmedName)}|${row.amountCents}`;
      const occurrenceIndex = occurrenceCounts.get(baseKey) ?? 0;
      occurrenceCounts.set(baseKey, occurrenceIndex + 1);

      const externalId = computeStatementFingerprint({
        dateYmd,
        description: trimmedName,
        amountCents: row.amountCents,
        occurrenceIndex,
      });

      candidates.push({
        dateYmd,
        potId:
          category.value === "Pots" && row.potId ? row.potId.trim() : null,
        transaction: Transaction.create({
          id: randomUUID(),
          userId: input.userId,
          avatar: "",
          name: trimmedName,
          category,
          date,
          amount: Money.fromCents(row.amountCents),
          recurring: Boolean(row.recurring),
          source: input.source,
          externalId,
          createdAt: now,
        }),
      });
    }

    return this.unitOfWork.execute(async (tx) => {
      const candidateExternalIds = candidates
        .map((item) => item.transaction.externalId)
        .filter((id): id is string => id !== null);

      const existingExternalIds =
        await this.transactionRepository.findExistingExternalIds(
          input.userId,
          candidateExternalIds,
          tx,
        );

      const hasPotCandidates = candidates.some(
        (item) => item.transaction.category.value === "Pots",
      );
      const existingPotDayAmountCounts = new Map<string, number>();

      if (hasPotCandidates) {
        const existingPotTxs =
          await this.transactionRepository.findByUserIdAndCategories(
            input.userId,
            [TransactionCategory.create("Pots")],
            tx,
          );
        for (const existing of existingPotTxs) {
          const key = `${existing.date.toISOString().slice(0, 10)}|${existing.amount.cents}`;
          existingPotDayAmountCounts.set(
            key,
            (existingPotDayAmountCounts.get(key) ?? 0) + 1,
          );
        }
      }

      const seenCandidatePotKeys = new Map<string, number>();
      const acceptedCandidates: typeof candidates = [];

      for (const candidate of candidates) {
        const extId = candidate.transaction.externalId;
        if (extId !== null && existingExternalIds.has(extId)) {
          continue;
        }

        if (candidate.transaction.category.value === "Pots") {
          const key = `${candidate.dateYmd}|${candidate.transaction.amount.cents}`;
          const existingCount = existingPotDayAmountCounts.get(key) ?? 0;
          const seenCount = seenCandidatePotKeys.get(key) ?? 0;
          seenCandidatePotKeys.set(key, seenCount + 1);
          if (seenCount < existingCount) {
            continue;
          }
        }

        acceptedCandidates.push(candidate);
      }

      const toInsert = acceptedCandidates.map((item) => item.transaction);
      const skippedCount = candidates.length - toInsert.length;

      if (toInsert.length === 0) {
        return {
          importedCount: 0,
          skippedCount,
        };
      }

      await this.transactionRepository.saveMany(toInsert, tx);

      // Sync confirmed Pots transactions to their target pots atomically
      if (this.potRepository) {
        for (const accepted of acceptedCandidates) {
          if (
            accepted.transaction.category.value !== "Pots" ||
            !accepted.potId
          ) {
            continue;
          }
          const pot = await this.potRepository.findById(
            accepted.potId,
            input.userId,
            tx,
          );
          if (!pot) {
            continue;
          }
          if (accepted.transaction.amount.isNegative()) {
            pot.deposit(accepted.transaction.amount.abs(), now);
            await this.potRepository.save(pot, tx);
          } else if (
            accepted.transaction.amount.isPositive() &&
            pot.total.cents > 0
          ) {
            const withdrawCents = Math.min(
              accepted.transaction.amount.cents,
              pot.total.cents,
            );
            if (withdrawCents > 0) {
              pot.withdraw(Money.fromCents(withdrawCents), now);
              await this.potRepository.save(pot, tx);
            }
          }
        }
      }

      if (input.balanceMode !== "none") {
        const balance = await this.accountBalanceRepository.findByUserId(
          input.userId,
          tx,
        );
        if (!balance) {
          throw new NotFoundError("Account balance not found.", {
            userId: input.userId,
          });
        }

        let addedIncomeCents = 0;
        let addedExpensesCents = 0;
        for (const item of toInsert) {
          if (item.amount.isPositive()) {
            addedIncomeCents += item.amount.cents;
          } else if (item.amount.isNegative()) {
            addedExpensesCents += Math.abs(item.amount.cents);
          }
        }

        const nextIncome = Money.fromCents(
          balance.income.cents + addedIncomeCents,
        );
        const nextExpenses = Money.fromCents(
          balance.expenses.cents + addedExpensesCents,
        );

        const nextCurrent =
          input.balanceMode === "set_statement_balance"
            ? Money.fromCents(input.statementBalanceCents ?? 0)
            : Money.fromCents(
                Math.max(
                  0,
                  balance.current.cents + addedIncomeCents - addedExpensesCents,
                ),
              );

        balance.update(
          {
            current: nextCurrent,
            income: nextIncome,
            expenses: nextExpenses,
          },
          now,
        );
        await this.accountBalanceRepository.save(balance, tx);
      }

      return {
        importedCount: toInsert.length,
        skippedCount,
      };
    });
  }
}
