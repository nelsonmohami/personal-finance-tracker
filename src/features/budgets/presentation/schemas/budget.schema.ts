import { z } from "zod";
import { ThemeColor, TRANSACTION_CATEGORIES } from "@/shared/domain";

const VALID_THEME_HEXES = new Set<string>(
  ThemeColor.all().map((color) => color.hex.toLowerCase()),
);
const VALID_CATEGORIES = new Set<string>(TRANSACTION_CATEGORIES);

const DECIMAL_MONEY_REGEX = /^\d+(?:\.\d{1,2})?$/;

export const budgetFormSchema = z.object({
  category: z
    .string()
    .trim()
    .refine((value) => VALID_CATEGORIES.has(value), {
      message: "Please select a valid category.",
    }),
  maximum: z
    .string()
    .trim()
    .min(1, "Maximum spend is required.")
    .refine((value) => DECIMAL_MONEY_REGEX.test(value), {
      message: "Enter a valid positive amount (up to 2 decimal places).",
    })
    .refine((value) => Number.parseFloat(value) > 0, {
      message: "Maximum spend must be greater than zero.",
    }),
  theme: z
    .string()
    .trim()
    .refine((value) => VALID_THEME_HEXES.has(value.toLowerCase()), {
      message: "Please select a valid theme color.",
    }),
});

export type BudgetFormValues = z.infer<typeof budgetFormSchema>;
