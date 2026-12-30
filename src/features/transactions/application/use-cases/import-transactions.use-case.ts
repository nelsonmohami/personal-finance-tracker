import { randomUUID } from "node:crypto";
import {
  Money,
  NotFoundError,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import type { Clock, UnitOfWork } from "@/shared/application/ports";
import type { AccountBalanceRepository } from "@/features/balance/domain";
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
    const candidates: Transaction[] = [];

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

      const baseKey = `${dateYmd}|${normalizeDescriptionForFingerprint(trimmedName)}|${row.amountCents}`;
      const occurrenceIndex = occurrenceCounts.get(baseKey) ?? 0;
      occurrenceCounts.set(baseKey, occurrenceIndex + 1);

      const externalId = computeStatementFingerprint({
        dateYmd,
        description: trimmedName,
        amountCents: row.amountCents,
        occurrenceIndex,
      });

      candidates.push(
        Transaction.create({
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
      );
    }

    return this.unitOfWork.execute(async (tx) => {
      const candidateExternalIds = candidates
        .map((item) => item.externalId)
        .filter((id): id is string => id !== null);

      const existingExternalIds =
        await this.transactionRepository.findExistingExternalIds(
          input.userId,
          candidateExternalIds,
          tx,
        );

      const toInsert = candidates.filter(
        (item) =>
          item.externalId === null || !existingExternalIds.has(item.externalId),
      );
      const skippedCount = candidates.length - toInsert.length;

      if (toInsert.length === 0) {
        return {
          importedCount: 0,
          skippedCount,
        };
      }

      await this.transactionRepository.saveMany(toInsert, tx);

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
