import { randomUUID } from "node:crypto";
import {
  Currency,
  Money,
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
import type {
  CreateTransactionInput,
  TransactionType,
} from "../dtos/transaction-mutation.dto";
import { toTransactionDto } from "./list-transactions.use-case";

export function parseSignedTransactionAmount(
  amountDecimal: string | number,
  type: TransactionType,
): Money {
  const positiveAmount = Money.fromDecimal(amountDecimal);
  if (!positiveAmount.isPositive()) {
    throw new ValidationError("Transaction amount must be greater than zero.", {
      amount: "Amount must be greater than zero.",
    });
  }
  return type === "expense" ? positiveAmount.negate() : positiveAmount;
}

export function parseTransactionDate(dateIso: string, now?: Date): Date {
  const trimmed = dateIso.trim();
  if (trimmed.length === 0) {
    throw new ValidationError("Transaction date is required.", {
      date: "Date is required.",
    });
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    if (now && trimmed === now.toISOString().slice(0, 10)) {
      return new Date(now.getTime());
    }
    const parsed = new Date(`${trimmed}T12:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError("Invalid transaction date.", {
        date: "Enter a valid date.",
      });
    }
    return parsed;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError("Invalid transaction date.", {
      date: "Enter a valid date.",
    });
  }
  return parsed;
}

export class CreateTransactionUseCase {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly accountBalanceRepository: AccountBalanceRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreateTransactionInput): Promise<TransactionDto> {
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
    const signedAmount = parseSignedTransactionAmount(
      input.amountDecimal,
      input.type,
    );
    const now = this.clock.now();
    const date = parseTransactionDate(input.dateIso, now);

    const transaction = Transaction.create({
      id: randomUUID(),
      userId: input.userId,
      avatar: "",
      name: trimmedName,
      category,
      date,
      amount: signedAmount,
      recurring: input.recurring,
      createdAt: now,
    });

    return this.unitOfWork.execute(async (tx) => {
      const balance = await this.accountBalanceRepository.findByUserId(
        input.userId,
        tx,
      );
      if (!balance) {
        throw new NotFoundError("Account balance not found.", {
          userId: input.userId,
        });
      }

      balance.applyTransaction(signedAmount, now);
      await this.accountBalanceRepository.save(balance, tx);
      await this.transactionRepository.save(transaction, tx);

      return toTransactionDto(transaction, currency);
    });
  }
}

