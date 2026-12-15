import { z } from "zod";
import { SUPPORTED_CURRENCY_CODES } from "@/shared/domain";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(100, "Name must be 100 characters or fewer."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Passwords must be at least 8 characters."),
  currency: z.enum(SUPPORTED_CURRENCY_CODES),
});

export type SignupFormValues = z.infer<typeof signupSchema>;

export const updateCurrencyPreferenceSchema = z.object({
  currency: z.enum(SUPPORTED_CURRENCY_CODES),
});

export type UpdateCurrencyPreferenceValues = z.infer<
  typeof updateCurrencyPreferenceSchema
>;
