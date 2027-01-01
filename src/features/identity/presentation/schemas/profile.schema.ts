import { z } from "zod";
import {
  Currency,
  MAX_FINANCIAL_MONTH_START_DAY,
  MIN_FINANCIAL_MONTH_START_DAY,
} from "@/shared/domain";
import { USER_MAX_NAME_LENGTH } from "@/features/identity/domain";
import { ALLOWED_AVATAR_VALUES } from "@/features/identity/application";

const SUPPORTED_CURRENCY_CODES = new Set<string>(
  Currency.all().map((c) => c.code),
);

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Display name is required.")
    .max(
      USER_MAX_NAME_LENGTH,
      `Display name must be ${USER_MAX_NAME_LENGTH} characters or fewer.`,
    ),
  image: z
    .string()
    .nullable()
    .refine(
      (val) => val === null || val === "" || ALLOWED_AVATAR_VALUES.has(val),
      { message: "Please select a valid avatar preset." },
    ),
});

export const updateCurrencySchema = z.object({
  currency: z
    .string()
    .trim()
    .refine((code) => SUPPORTED_CURRENCY_CODES.has(code), {
      message: "Please select a supported currency.",
    }),
});

export const updateFinancialMonthStartDaySchema = z.object({
  financialMonthStartDay: z
    .number()
    .int("Start day must be a whole number.")
    .min(
      MIN_FINANCIAL_MONTH_START_DAY,
      `Start day must be between ${MIN_FINANCIAL_MONTH_START_DAY} and ${MAX_FINANCIAL_MONTH_START_DAY}.`,
    )
    .max(
      MAX_FINANCIAL_MONTH_START_DAY,
      `Start day must be between ${MIN_FINANCIAL_MONTH_START_DAY} and ${MAX_FINANCIAL_MONTH_START_DAY}.`,
    ),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    message: "New password must be different from your current password.",
  });

export const deleteAccountSchema = z.object({
  confirmationEmail: z
    .string()
    .trim()
    .min(1, "Please type your account email to confirm."),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;
export type UpdateCurrencyFormValues = z.infer<typeof updateCurrencySchema>;
export type UpdateFinancialMonthStartDayFormValues = z.infer<
  typeof updateFinancialMonthStartDaySchema
>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
export type DeleteAccountFormValues = z.infer<typeof deleteAccountSchema>;
