import { z } from "zod";
import { TRANSACTION_CATEGORIES } from "@/shared/domain";

export const transactionFormSchema = z.object({
  type: z.enum(["expense", "income"]),
  name: z
    .string()
    .trim()
    .min(1, "Enter a recipient or sender name.")
    .max(80, "Name must be 80 characters or fewer."),
  category: z.enum(TRANSACTION_CATEGORIES),
  amount: z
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
        return Number.isFinite(numeric) && numeric > 0 && numeric <= 999_999_999.99;
      },
      "Amount must be greater than zero.",
    ),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date."),
  recurring: z.boolean(),
});

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;
