import { Money, NotFoundError, ValidationError } from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import type { AccountBalanceRepository } from "@/features/balance/domain";
import type {
  AccountBalanceDto,
  UpdateAccountBalanceInput,
} from "../dtos/account-balance.dto";

function parseNonNegativeMoney(
  value: string | number,
  field: "current" | "income" | "expenses",
): Money {
  try {
    const money = Money.fromDecimal(value);
    if (money.isNegative()) {
      throw new ValidationError(
        `Account balance ${field} cannot be negative.`,
        { [field]: "Amount must be 0 or greater." },
      );
    }
    return money;
  } catch (error) {
    if (error instanceof ValidationError) {
      throw new ValidationError(error.message, {
        [field]: error.fieldErrors?.amount ?? "Enter a valid non-negative amount.",
      });
    }
    throw error;
  }
}

export class UpdateAccountBalanceUseCase {
  constructor(
    private readonly accountBalanceRepository: AccountBalanceRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateAccountBalanceInput): Promise<AccountBalanceDto> {
    const fieldErrors: Record<string, string> = {};

    let current: Money | null = null;
    try {
      current = parseNonNegativeMoney(input.currentDecimal, "current");
    } catch (error) {
      if (error instanceof ValidationError) {
        fieldErrors.current = error.fieldErrors?.current ?? error.message;
      } else {
        throw error;
      }
    }

    let income: Money | undefined;
    if (input.incomeDecimal !== undefined) {
      try {
        income = parseNonNegativeMoney(input.incomeDecimal, "income");
      } catch (error) {
        if (error instanceof ValidationError) {
          fieldErrors.income = error.fieldErrors?.income ?? error.message;
        } else {
          throw error;
        }
      }
    }

    let expenses: Money | undefined;
    if (input.expensesDecimal !== undefined) {
      try {
        expenses = parseNonNegativeMoney(input.expensesDecimal, "expenses");
      } catch (error) {
        if (error instanceof ValidationError) {
          fieldErrors.expenses = error.fieldErrors?.expenses ?? error.message;
        } else {
          throw error;
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0 || !current) {
      throw new ValidationError(
        "Please enter valid non-negative balance amounts.",
        fieldErrors,
      );
    }

    const balance = await this.accountBalanceRepository.findByUserId(
      input.userId,
    );
    if (!balance) {
      throw new NotFoundError("Account balance not found.", {
        userId: input.userId,
      });
    }

    const now = this.clock.now();
    balance.update({ current, income, expenses }, now);
    await this.accountBalanceRepository.save(balance);

    return {
      id: balance.id,
      userId: balance.userId,
      currentCents: balance.current.cents,
      incomeCents: balance.income.cents,
      expensesCents: balance.expenses.cents,
      updatedAt: balance.updatedAt,
    };
  }
}

