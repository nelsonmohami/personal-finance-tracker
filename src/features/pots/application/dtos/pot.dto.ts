import type { CurrencyCode, ThemeColorHex, ThemeColorName } from "@/shared/domain";

export interface PotDto {
  readonly id: string;
  readonly name: string;
  readonly targetCents: number;
  readonly formattedTarget: string;
  readonly totalCents: number;
  readonly formattedTotal: string;
  readonly percentage: number;
  readonly formattedPercentage: string;
  readonly themeHex: ThemeColorHex;
  readonly themeName: ThemeColorName;
  readonly createdAtIso: string;
  readonly updatedAtIso: string;
}

export interface PotsListDto {
  readonly pots: readonly PotDto[];
  readonly totalSavedCents: number;
  readonly formattedTotalSaved: string;
  readonly currencyCode: CurrencyCode;
  readonly currencySymbol: string;
}

export interface CreatePotInput {
  readonly userId: string;
  readonly name: string;
  readonly targetDecimal: string | number;
  readonly themeHex: string;
  readonly currencyCode?: string;
}

export interface UpdatePotInput {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly targetDecimal: string | number;
  readonly themeHex: string;
  readonly currencyCode?: string;
}

export interface DeletePotInput {
  readonly id: string;
  readonly userId: string;
}

export interface PotTransferInput {
  readonly id: string;
  readonly userId: string;
  readonly amountDecimal: string | number;
  readonly currencyCode?: string;
}

export interface TransferBetweenPotsInput {
  readonly sourcePotId: string;
  readonly destinationPotId: string;
  readonly userId: string;
  readonly amountDecimal: string | number;
  readonly currencyCode?: string;
}

export interface TransferBetweenPotsResultDto {
  readonly sourcePot: PotDto;
  readonly destinationPot: PotDto;
}
