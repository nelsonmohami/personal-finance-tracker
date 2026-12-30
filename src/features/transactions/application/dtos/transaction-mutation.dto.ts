export type TransactionType = "expense" | "income";

export interface CreateTransactionInput {
  readonly userId: string;
  readonly name: string;
  readonly category: string;
  readonly type: TransactionType;
  readonly amountDecimal: string | number;
  readonly dateIso: string;
  readonly recurring: boolean;
  readonly currencyCode?: string;
}

export interface UpdateTransactionInput {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly category: string;
  readonly type: TransactionType;
  readonly amountDecimal: string | number;
  readonly dateIso: string;
  readonly recurring: boolean;
  readonly currencyCode?: string;
}

export interface DeleteTransactionInput {
  readonly id: string;
  readonly userId: string;
}

