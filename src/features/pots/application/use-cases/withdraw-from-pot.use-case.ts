import { randomUUID } from "node:crypto";
import {
  Currency,
  Money,
  NotFoundError,
  TransactionCategory,
} from "@/shared/domain";
import type { Clock, UnitOfWork } from "@/shared/application/ports";
import type { AccountBalanceRepository } from "@/features/balance/domain";
import {
  Transaction,
  type TransactionRepository,
} from "@/features/transactions/domain";
import type { PotRepository } from "@/features/pots/domain";
import type { PotDto, PotTransferInput } from "../dtos/pot.dto";
import { toPotDto } from "./list-pots.use-case";

export class WithdrawFromPotUseCase {
  constructor(
    private readonly potRepository: PotRepository,
    private readonly accountBalanceRepository: AccountBalanceRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly transactionRepository?: TransactionRepository,
  ) {}

  async execute(input: PotTransferInput): Promise<PotDto> {
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();
    const amount = Money.fromDecimal(input.amountDecimal);
    const now = this.clock.now();

    return this.unitOfWork.execute(async (tx) => {
      const pot = await this.potRepository.findById(
        input.id,
        input.userId,
        tx,
      );
      if (!pot) {
        throw new NotFoundError("Pot not found.", { potId: input.id });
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

      pot.withdraw(amount, now);
      balance.credit(amount, now);

      await this.potRepository.save(pot, tx);
      await this.accountBalanceRepository.save(balance, tx);

      if (this.transactionRepository) {
        const ledgerTx = Transaction.create({
          id: randomUUID(),
          userId: input.userId,
          avatar: "",
          name: `Withdrawal from ${pot.name}`.slice(0, 80),
          category: TransactionCategory.create("Pots"),
          date: now,
          amount: Money.fromCents(amount.cents),
          recurring: false,
          source: "manual",
          externalId: null,
          createdAt: now,
        });
        await this.transactionRepository.save(ledgerTx, tx);
      }

      return toPotDto(pot, currency);
    });
  }
}
