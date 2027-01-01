"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/shared/presentation/components/ui/button";
import { loginAction, loginDemoAction } from "../actions/auth.actions";
import { loginSchema, type LoginFormValues } from "../schemas/auth.schema";
import { GoogleAuthButton } from "./google-auth-button";

export interface LoginFormProps {
  readonly isGoogleAuthEnabled?: boolean;
  readonly initialError?: string | null;
}

export function LoginForm({
  isGoogleAuthEnabled = false,
  initialError = null,
}: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(initialError);
  const [isSubmitting, startSubmitTransition] = useTransition();
  const [isDemoLoading, startDemoTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const isBusy = isSubmitting || isDemoLoading;

  const onSubmit = (values: LoginFormValues) => {
    setFormError(null);
    startSubmitTransition(async () => {
      const result = await loginAction(values);
      if (result?.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          if (field === "email" || field === "password") {
            setError(field, { message });
          }
        }
      }
      if (result?.error) {
        setFormError(result.error);
      }
    });
  };

  const handleDemoLogin = () => {
    setFormError(null);
    startDemoTransition(async () => {
      const result = await loginDemoAction();
      if (result?.error) {
        setFormError(result.error);
      }
    });
  };

  return (
    <div className="flex flex-col gap-space-400">
      <h1 className="text-preset-1 text-grey-900">Login</h1>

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
            disabled={isBusy}
            onError={(message) => setFormError(message)}
          />
          <div className="flex items-center gap-space-150" aria-hidden="true">
            <span className="h-px flex-1 bg-grey-100" />
            <span className="text-preset-5 text-grey-500">or</span>
            <span className="h-px flex-1 bg-grey-100" />
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-space-250">
        <div className="flex flex-col gap-space-50">
          <label htmlFor="login-email" className="text-preset-5-bold text-grey-500">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            disabled={isBusy}
            {...register("email")}
            className="h-[45px] w-full rounded-lg border border-beige-500 bg-white px-space-250 text-preset-4 text-grey-900 placeholder:text-beige-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1 aria-[invalid=true]:border-red"
          />
          {errors.email && (
            <p id="login-email-error" role="alert" className="text-preset-5 text-red">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-space-50">
          <label htmlFor="login-password" className="text-preset-5-bold text-grey-500">
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              disabled={isBusy}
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
          {errors.password && (
            <p id="login-password-error" role="alert" className="text-preset-5 text-red">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-space-150 pt-space-100">
          <Button
            type="submit"
            disabled={isBusy}
            className="h-[53px] w-full rounded-lg bg-grey-900 text-preset-4-bold text-white hover:bg-grey-500 focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
          >
            {isSubmitting ? "Logging in..." : "Login"}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={handleDemoLogin}
            className="h-[53px] w-full rounded-lg border-beige-500 bg-beige-100 text-preset-4-bold text-grey-900 hover:bg-white focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
          >
            {isDemoLoading ? "Signing in to Demo..." : "Demo Account"}
          </Button>
        </div>
      </form>

      <p className="text-center text-preset-4 text-grey-500">
        Need to create an account?{" "}
        <Link
          href="/signup"
          className="text-preset-4-bold text-grey-900 underline underline-offset-4 hover:text-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 rounded-xs"
        >
          Sign Up
        </Link>
      </p>
    </div>
  );
}
