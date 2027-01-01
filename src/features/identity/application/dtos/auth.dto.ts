import type { CurrencyCode } from "@/shared/domain";

export interface RegisterUserInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
  readonly currency?: string;
  readonly includeSampleData?: boolean;
  readonly startingBalanceDecimal?: string | number;
}

export interface LoginUserInput {
  readonly email: string;
  readonly password: string;
}

export interface UpdateCurrencyPreferenceInput {
  readonly userId: string;
  readonly currency: string;
}

export interface AuthenticatedUserDto {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly currency: CurrencyCode;
}

export interface AuthSession {
  readonly userId: string;
  readonly name: string;
  readonly email: string;
  readonly image?: string | null;
  readonly currency: CurrencyCode;
  readonly financialMonthStartDay: number;
}
