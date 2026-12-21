export interface AccountBalanceDto {
  readonly id: string;
  readonly userId: string;
  readonly currentCents: number;
  readonly incomeCents: number;
  readonly expensesCents: number;
  readonly updatedAt: Date;
}

export interface UpdateAccountBalanceInput {
  readonly userId: string;
  readonly currentDecimal: string | number;
  readonly incomeDecimal?: string | number;
  readonly expensesDecimal?: string | number;
}
