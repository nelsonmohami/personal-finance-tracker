import { randomUUID } from "node:crypto";
import { Currency, Money, ThemeColor } from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import { Pot, type PotRepository } from "@/features/pots/domain";
import type { CreatePotInput, PotDto } from "../dtos/pot.dto";
import { toPotDto } from "./list-pots.use-case";

export class CreatePotUseCase {
  constructor(
    private readonly potRepository: PotRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreatePotInput): Promise<PotDto> {
    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();

    const target = Money.fromDecimal(input.targetDecimal);
    const theme = ThemeColor.fromHex(input.themeHex);

    const pot = Pot.create({
      id: randomUUID(),
      userId: input.userId,
      name: input.name,
      target,
      theme,
      now: this.clock.now(),
    });

    await this.potRepository.save(pot);
    return toPotDto(pot, currency);
  }
}
