import { NotFoundError } from "@/shared/domain";
import type { Clock, UnitOfWork } from "@/shared/application/ports";
import type { AccountBalanceRepository } from "@/features/balance/domain";
import type { TransactionRepository } from "@/features/transactions/domain";
import type { DeleteTransactionInput } from "../dtos/transaction-mutation.dto";

export class DeleteTransactionUseCase {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly accountBalanceRepository: AccountBalanceRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(input: DeleteTransactionInput): Promise<void> {
    const now = this.clock.now();

    await this.unitOfWork.execute(async (tx) => {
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

      balance.revertTransaction(existing.amount, now);
      await this.accountBalanceRepository.save(balance, tx);
      await this.transactionRepository.delete(existing.id, input.userId, tx);
    });
  }
}

