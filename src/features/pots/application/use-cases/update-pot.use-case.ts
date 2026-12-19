import { Currency, Money, NotFoundError, ThemeColor } from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import type { PotRepository } from "@/features/pots/domain";
import type { PotDto, UpdatePotInput } from "../dtos/pot.dto";
import { toPotDto } from "./list-pots.use-case";

export class UpdatePotUseCase {
  constructor(
    private readonly potRepository: PotRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdatePotInput): Promise<PotDto> {
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();

    const pot = await this.potRepository.findById(input.id, input.userId);
    if (!pot) {
      throw new NotFoundError("Pot not found.", { potId: input.id });
    }

    const target = Money.fromDecimal(input.targetDecimal);
    const theme = ThemeColor.fromHex(input.themeHex);

    pot.updateDetails({
      name: input.name,
      target,
      theme,
      now: this.clock.now(),
    });

    await this.potRepository.save(pot);
    return toPotDto(pot, currency);
  }
}
