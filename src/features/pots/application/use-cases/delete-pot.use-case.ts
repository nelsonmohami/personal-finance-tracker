import { NotFoundError } from "@/shared/domain";
import type { Clock, UnitOfWork } from "@/shared/application/ports";
import type { AccountBalanceRepository } from "@/features/balance/domain";
import type { PotRepository } from "@/features/pots/domain";
import type { DeletePotInput } from "../dtos/pot.dto";

export class DeletePotUseCase {
  constructor(
    private readonly potRepository: PotRepository,
    private readonly accountBalanceRepository: AccountBalanceRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(input: DeletePotInput): Promise<void> {
    await this.unitOfWork.execute(async (tx) => {
      const pot = await this.potRepository.findById(
        input.id,
        input.userId,
        tx,
      );
      if (!pot) {
        throw new NotFoundError("Pot not found.", { potId: input.id });
      }

      if (pot.total.isPositive()) {
        const balance = await this.accountBalanceRepository.findByUserId(
          input.userId,
          tx,
        );
        if (!balance) {
          throw new NotFoundError("Account balance not found.", {
            userId: input.userId,
          });
        }

        balance.credit(pot.total, this.clock.now());
        await this.accountBalanceRepository.save(balance, tx);
      }

      await this.potRepository.deleteById(pot.id, input.userId, tx);
    });
  }
}
