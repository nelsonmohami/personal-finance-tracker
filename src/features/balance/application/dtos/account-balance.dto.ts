export interface AccountBalanceDto {
  readonly id: string;
  readonly userId: string;
  readonly currentCents: number;
  readonly incomeCents: number;
  readonly expensesCents: number;
  readonly updatedAt: Date;
}
