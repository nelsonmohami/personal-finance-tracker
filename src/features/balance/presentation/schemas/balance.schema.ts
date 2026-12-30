import { z } from "zod";

const nonNegativeAmountField = z
  .string()
  .trim()
  .min(1, "Enter an amount.")
  .refine(
    (value) => /^(?:\d+)(?:\.\d{1,2})?$/.test(value),
    "Enter a valid amount with up to 2 decimal places.",
  )
  .refine(
    (value) => {
      const numeric = Number(value);
      return Number.isFinite(numeric) && numeric >= 0 && numeric <= 999_999_999.99;
    },
    "Amount must be between 0 and 999,999,999.99.",
  );

export const updateBalanceFormSchema = z.object({
  current: nonNegativeAmountField,
  income: nonNegativeAmountField,
  expenses: nonNegativeAmountField,
});

export type UpdateBalanceFormValues = z.infer<typeof updateBalanceFormSchema>;

