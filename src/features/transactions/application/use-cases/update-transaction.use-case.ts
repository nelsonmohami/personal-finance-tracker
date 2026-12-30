import {
  Currency,
  NotFoundError,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import type { Clock, UnitOfWork } from "@/shared/application/ports";
import type { AccountBalanceRepository } from "@/features/balance/domain";
import {
  Transaction,
  type TransactionRepository,
} from "@/features/transactions/domain";
import type { TransactionDto } from "../dtos/transaction-list.dto";
import type { UpdateTransactionInput } from "../dtos/transaction-mutation.dto";
import {
  parseSignedTransactionAmount,
  parseTransactionDate,
} from "./create-transaction.use-case";
import { toTransactionDto } from "./list-transactions.use-case";

export class UpdateTransactionUseCase {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly accountBalanceRepository: AccountBalanceRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateTransactionInput): Promise<TransactionDto> {
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();

    const trimmedName = input.name.trim();
    if (trimmedName.length === 0) {
      throw new ValidationError("Transaction name is required.", {
        name: "Enter a recipient or sender name.",
      });
    }
    if (trimmedName.length > 80) {
      throw new ValidationError("Transaction name is too long.", {
        name: "Name must be 80 characters or fewer.",
      });
    }

    const category = TransactionCategory.create(input.category);
    const nextAmount = parseSignedTransactionAmount(
      input.amountDecimal,
      input.type,
    );
    const date = parseTransactionDate(input.dateIso);
    const now = this.clock.now();

    return this.unitOfWork.execute(async (tx) => {
      const existing = await this.transactionRepository.findById(
        input.id,
        input.userId,
        tx,
      );
      if (!existing) {
        throw new NotFoundError("Transaction not found.", {
          transactionId: input.id,
        });
      }

      const balance = await this.accountBalanceRepository.findByUserId(
        input.userId,
        tx,
      );
      if (!balance) {
        throw new NotFoundError("Account balance not found.", {
          userId: input.userId,
        });
      }

      if (!existing.amount.equals(nextAmount)) {
        balance.replaceTransaction(existing.amount, nextAmount, now);
        await this.accountBalanceRepository.save(balance, tx);
      }

      const updated = Transaction.reconstitute({
        id: existing.id,
        userId: existing.userId,
        avatar: existing.avatar,
        name: trimmedName,
        category,
        date,
        amount: nextAmount,
        recurring: input.recurring,
        createdAt: existing.createdAt,
      });

      await this.transactionRepository.save(updated, tx);

      return toTransactionDto(updated, currency);
    });
  }
}

