"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { Currency } from "@/shared/domain";
import { Button } from "@/shared/presentation/components/ui/button";
import { signupAction } from "../actions/auth.actions";
import { signupSchema, type SignupFormValues } from "../schemas/auth.schema";
import { GoogleAuthButton } from "./google-auth-button";

const CURRENCY_OPTIONS = Currency.all();

export interface SignupFormProps {
  readonly isGoogleAuthEnabled?: boolean;
}

export function SignupForm({ isGoogleAuthEnabled = false }: SignupFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, startTransition] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      currency: Currency.DEFAULT_CODE,
      includeSampleData: false,
      startingBalance: "",
    },
  });

  const selectedCurrencyCode =
    useWatch({ control, name: "currency" }) ?? Currency.DEFAULT_CODE;
  const includeSampleData =
    useWatch({ control, name: "includeSampleData" }) ?? false;
  const selectedCurrencySymbol = Currency.fromCode(selectedCurrencyCode).symbol;

  const onSubmit = (values: SignupFormValues) => {
    setFormError(null);
    startTransition(async () => {
      const result = await signupAction(values);
      if (result?.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          if (
            field === "name" ||
            field === "email" ||
            field === "password" ||
            field === "currency" ||
            field === "startingBalance"
          ) {
            setError(field, { message });
          }
        }
      }
      if (result?.error) {
        setFormError(result.error);
      }
    });
  };

  return (
    <div className="flex flex-col gap-space-400">
      <h1 className="text-preset-1 text-grey-900">Sign Up</h1>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-red/30 bg-red/10 px-space-200 py-space-150 text-preset-4 text-red"
        >
          {formError}
        </div>
      )}

      {isGoogleAuthEnabled ? (
        <div className="flex flex-col gap-space-250">
          <GoogleAuthButton
            disabled={isSubmitting}
            onError={(message) => setFormError(message)}
          />
          <div className="flex items-center gap-space-150" aria-hidden="true">
            <span className="h-px flex-1 bg-grey-100" />
            <span className="text-preset-5 text-grey-500">or</span>
            <span className="h-px flex-1 bg-grey-100" />
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-space-200">
        <div className="flex flex-col gap-space-50">
          <label htmlFor="signup-name" className="text-preset-5-bold text-grey-500">
            Name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "signup-name-error" : undefined}
            disabled={isSubmitting}
            {...register("name")}
            className="h-[45px] w-full rounded-lg border border-beige-500 bg-white px-space-250 text-preset-4 text-grey-900 placeholder:text-beige-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1 aria-[invalid=true]:border-red"
          />
          {errors.name && (
            <p id="signup-name-error" role="alert" className="text-preset-5 text-red">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-space-50">
          <label htmlFor="signup-email" className="text-preset-5-bold text-grey-500">
            Email
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "signup-email-error" : undefined}
            disabled={isSubmitting}
            {...register("email")}
            className="h-[45px] w-full rounded-lg border border-beige-500 bg-white px-space-250 text-preset-4 text-grey-900 placeholder:text-beige-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1 aria-[invalid=true]:border-red"
          />
          {errors.email && (
            <p id="signup-email-error" role="alert" className="text-preset-5 text-red">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-space-50">
          <label htmlFor="signup-password" className="text-preset-5-bold text-grey-500">
            Create Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "signup-password-error" : "signup-password-help"
              }
              disabled={isSubmitting}
              {...register("password")}
              className="h-[45px] w-full rounded-lg border border-beige-500 bg-white pl-space-250 pr-11 text-preset-4 text-grey-900 placeholder:text-beige-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1 aria-[invalid=true]:border-red"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-grey-500 hover:text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password ? (
            <p id="signup-password-error" role="alert" className="text-preset-5 text-red">
              {errors.password.message}
            </p>
          ) : (
            <p id="signup-password-help" className="text-right text-preset-5 text-grey-500">
              Passwords must be at least 8 characters
            </p>
          )}
        </div>

        <div className="flex flex-col gap-space-50">
          <label htmlFor="signup-currency" className="text-preset-5-bold text-grey-500">
            Preferred Currency
          </label>
          <select
            id="signup-currency"
            aria-invalid={Boolean(errors.currency)}
            aria-describedby={errors.currency ? "signup-currency-error" : undefined}
            disabled={isSubmitting}
            {...register("currency")}
            className="h-[45px] w-full rounded-lg border border-beige-500 bg-white px-space-250 text-preset-4 text-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1 aria-[invalid=true]:border-red"
          >
            {CURRENCY_OPTIONS.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {currency.code} — {currency.name} ({currency.symbol})
              </option>
            ))}
          </select>
          {errors.currency && (
            <p id="signup-currency-error" role="alert" className="text-preset-5 text-red">
              {errors.currency.message}
            </p>
          )}
        </div>

        {!includeSampleData && (
          <div className="flex flex-col gap-space-50">
            <label htmlFor="signup-starting-balance" className="text-preset-5-bold text-grey-500">
              Starting Balance <span className="font-normal text-grey-500/80">(optional)</span>
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-space-250 top-1/2 -translate-y-1/2 text-preset-4 text-beige-500"
              >
                {selectedCurrencySymbol}
              </span>
              <input
                id="signup-starting-balance"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                aria-invalid={Boolean(errors.startingBalance)}
                aria-describedby={
                  errors.startingBalance ? "signup-starting-balance-error" : undefined
                }
                disabled={isSubmitting}
                {...register("startingBalance")}
                className="h-[45px] w-full rounded-lg border border-beige-500 bg-white pl-space-500 pr-space-250 text-preset-4 tabular-nums text-grey-900 placeholder:text-beige-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1 aria-[invalid=true]:border-red"
              />
            </div>
            {errors.startingBalance && (
              <p id="signup-starting-balance-error" role="alert" className="text-preset-5 text-red">
                {errors.startingBalance.message}
              </p>
            )}
          </div>
        )}

        <label
          htmlFor="signup-sample-data"
          className="flex cursor-pointer items-start gap-space-150 rounded-lg border border-grey-100 bg-beige-100/60 p-space-150"
        >
          <input
            id="signup-sample-data"
            type="checkbox"
            disabled={isSubmitting}
            {...register("includeSampleData")}
            className="mt-0.5 size-4 rounded border-beige-500 accent-grey-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900"
          />
          <span className="flex flex-col gap-0.5">
            <span className="text-preset-4-bold text-grey-900">
              Start with sample data
            </span>
            <span className="text-preset-5 text-grey-500">
              Pre-populate example transactions, budgets, and pots instead of starting fresh.
            </span>
          </span>
        </label>

        <div className="pt-space-150">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-[53px] w-full rounded-lg bg-grey-900 text-preset-4-bold text-white hover:bg-grey-500 focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
          >
            {isSubmitting ? "Creating Account..." : "Create Account"}
          </Button>
        </div>
      </form>

      <p className="text-center text-preset-4 text-grey-500">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-preset-4-bold text-grey-900 underline underline-offset-4 hover:text-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 rounded-xs"
        >
          Login
        </Link>
      </p>
    </div>
  );
}
