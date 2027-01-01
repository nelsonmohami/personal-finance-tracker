import { z } from "zod";
import { THEME_COLOR_CATALOG } from "@/shared/domain";
import { POT_MAX_NAME_LENGTH } from "@/features/pots/domain";

const VALID_THEME_HEXES = new Set<string>(
  THEME_COLOR_CATALOG.map((item) => item.hex),
);

const POSITIVE_DECIMAL_PATTERN = /^\d+(?:\.\d{1,2})?$/;

const positiveDecimalField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .regex(
      POSITIVE_DECIMAL_PATTERN,
      `Enter a valid ${label.toLowerCase()} with up to 2 decimal places.`,
    )
    .refine((value) => Number.parseFloat(value) > 0, {
      message: `${label} must be greater than zero.`,
    });

export const potFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Pot name is required.")
    .max(
      POT_MAX_NAME_LENGTH,
      `Pot name must be ${POT_MAX_NAME_LENGTH} characters or fewer.`,
    ),
  target: positiveDecimalField("Target"),
  theme: z
    .string()
    .trim()
    .toLowerCase()
    .refine((value) => VALID_THEME_HEXES.has(value), {
      message: "Please select a valid theme color.",
    }),
});

export type PotFormValues = z.infer<typeof potFormSchema>;

export const potMoneySchema = z.object({
  amount: positiveDecimalField("Amount"),
});

export type PotMoneyValues = z.infer<typeof potMoneySchema>;

export const transferBetweenPotsSchema = z.object({
  destinationPotId: z
    .string()
    .trim()
    .min(1, "Please select a destination pot."),
  amount: positiveDecimalField("Amount"),
});

export type TransferBetweenPotsValues = z.infer<
  typeof transferBetweenPotsSchema
>;
