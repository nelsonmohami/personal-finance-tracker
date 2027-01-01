import { randomUUID } from "node:crypto";
import {
  Currency,
  Money,
  NotFoundError,
  TransactionCategory,
  ValidationError,
} from "@/shared/domain";
import type { Clock, UnitOfWork } from "@/shared/application/ports";
import {
  Transaction,
  type TransactionRepository,
} from "@/features/transactions/domain";
import type { PotRepository } from "@/features/pots/domain";
import type {
  TransferBetweenPotsInput,
  TransferBetweenPotsResultDto,
} from "../dtos/pot.dto";
import { toPotDto } from "./list-pots.use-case";

export class TransferBetweenPotsUseCase {
  constructor(
    private readonly potRepository: PotRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: TransferBetweenPotsInput,
  ): Promise<TransferBetweenPotsResultDto> {
    if (input.sourcePotId === input.destinationPotId) {
      throw new ValidationError(
        "Source and destination pots must be different.",
        { destinationPotId: "Choose a different destination pot." },
      );
    }

    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();
    const amount = Money.fromDecimal(input.amountDecimal);
    if (!amount.isPositive()) {
      throw new ValidationError("Transfer amount must be greater than zero.", {
        amount: "Amount must be greater than zero.",
      });
    }

    const now = this.clock.now();

    return this.unitOfWork.execute(async (tx) => {
      const [sourcePot, destinationPot] = await Promise.all([
        this.potRepository.findById(input.sourcePotId, input.userId, tx),
        this.potRepository.findById(input.destinationPotId, input.userId, tx),
      ]);

      if (!sourcePot) {
        throw new NotFoundError("Source pot not found.", {
          potId: input.sourcePotId,
        });
      }
      if (!destinationPot) {
        throw new NotFoundError("Destination pot not found.", {
          potId: input.destinationPotId,
        });
      }

      sourcePot.withdraw(amount, now);
      destinationPot.deposit(amount, now);

      await this.potRepository.save(sourcePot, tx);
      await this.potRepository.save(destinationPot, tx);

      const ledgerTx = Transaction.create({
        id: randomUUID(),
        userId: input.userId,
        avatar: "",
        name: `Pot Transfer: ${sourcePot.name} → ${destinationPot.name}`.slice(
          0,
          80,
        ),
        category: TransactionCategory.create("Pots"),
        date: now,
        amount: Money.fromCents(-amount.cents),
        recurring: false,
        source: "manual",
        externalId: null,
        createdAt: now,
      });
      await this.transactionRepository.save(ledgerTx, tx);

      return {
        sourcePot: toPotDto(sourcePot, currency),
        destinationPot: toPotDto(destinationPot, currency),
      };
    });
  }
}
