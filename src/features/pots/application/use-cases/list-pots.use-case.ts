import { Currency, Money, ValidationError } from "@/shared/domain";
import type { Pot, PotRepository } from "@/features/pots/domain";
import type { PotDto, PotsListDto } from "../dtos/pot.dto";

export function toPotDto(pot: Pot, currency: Currency): PotDto {
  const percentage = pot.savedPercentage();
  return {
    id: pot.id,
    name: pot.name,
    targetCents: pot.target.cents,
    formattedTarget: pot.target.format(currency),
    totalCents: pot.total.cents,
    formattedTotal: pot.total.format(currency),
    percentage,
    formattedPercentage: `${percentage.toFixed(2)}%`,
    themeHex: pot.theme.hex,
    themeName: pot.theme.name,
    createdAtIso: pot.createdAt.toISOString(),
    updatedAtIso: pot.updatedAt.toISOString(),
  };
}

export class ListPotsUseCase {
  constructor(private readonly potRepository: PotRepository) {}

  async execute(input: {
    readonly userId: string;
    readonly currencyCode?: string;
  }): Promise<PotsListDto> {
    const userId = input.userId.trim();
    if (userId.length === 0) {
      throw new ValidationError("Authenticated userId is required.", {
        userId: "userId is required.",
      });
    }

    const currency = input.currencyCode
      ? Currency.fromCode(input.currencyCode)
      : Currency.default();

    const pots = await this.potRepository.findAllByUserId(userId);
    let totalSaved = Money.zero();
    for (const pot of pots) {
      totalSaved = totalSaved.add(pot.total);
    }

    return {
      pots: pots.map((pot) => toPotDto(pot, currency)),
      totalSavedCents: totalSaved.cents,
      formattedTotalSaved: totalSaved.format(currency),
      currencyCode: currency.code,
      currencySymbol: currency.symbol,
    };
  }
}
