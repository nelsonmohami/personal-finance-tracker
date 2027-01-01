"use client";

import { useState, useTransition } from "react";
import { ShieldAlert } from "lucide-react";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import { Input } from "@/shared/presentation/components/ui/input";
import { toast } from "@/shared/presentation/components/ui/sonner";
import type { UserProfileDto } from "@/features/identity/application";
import { changePasswordAction } from "../actions/profile.actions";
import { changePasswordSchema } from "../schemas/profile.schema";

export interface SecurityCardProps {
  readonly profile: UserProfileDto;
}

export function SecurityCard({ profile }: SecurityCardProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Readonly<Record<string, string>>
  >({});
  const [isPending, startTransition] = useTransition();
  const { start, done } = useNavigationProgress();

  function clearFieldError(field: string) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (profile.isDemoAccount) return;

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    start();
    startTransition(async () => {
      try {
        const result = await changePasswordAction(parsed.data);
        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {});
          toast.error(
            result.error ??
              (result.fieldErrors
                ? Object.values(result.fieldErrors)[0]
                : "Could not change password."),
          );
          return;
        }
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        toast.success("Password updated successfully.");
      } catch {
        toast.error("Something went wrong. Please try again.");
      } finally {
        done();
      }
    });
  }

  return (
    <section
      aria-labelledby="security-heading"
      className="flex flex-col gap-space-300 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      <div className="flex flex-col gap-space-50">
        <h2 id="security-heading" className="text-preset-2 text-grey-900">
          Security
        </h2>
        <p className="text-preset-4 text-grey-500">
          {profile.hasPassword
            ? "Update your password to keep your account secure."
            : "Manage how you sign in to your account."}
        </p>
      </div>

      {!profile.hasPassword ? (
        <div
          role="note"
          className="flex items-start gap-space-150 rounded-lg border border-beige-500/40 bg-beige-100 p-space-200 text-preset-4 text-grey-900"
        >
          <ShieldAlert
            className="mt-0.5 size-4 shrink-0 text-grey-500"
            aria-hidden="true"
          />
          <span>
            You signed in with Google. Password management and two-factor
            authentication are handled through your Google account.
          </span>
        </div>
      ) : (
        <>
          {profile.isDemoAccount ? (
            <div
              role="note"
              className="flex items-start gap-space-150 rounded-lg border border-beige-500/40 bg-beige-100 p-space-200 text-preset-4 text-grey-900"
            >
              <ShieldAlert
                className="mt-0.5 size-4 shrink-0 text-grey-500"
                aria-hidden="true"
              />
              <span>
                Password changes are disabled for the shared demo account so other
                visitors can continue exploring with the demo credentials.
              </span>
            </div>
          ) : null}

          <form
            onSubmit={handlePasswordSubmit}
            className="flex flex-col gap-space-200"
            noValidate
          >
        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="current-password-input"
            className="text-preset-5-bold text-grey-500"
          >
            Current Password
          </label>
          <Input
            id="current-password-input"
            type="password"
            autoComplete="current-password"
            disabled={profile.isDemoAccount || isPending}
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value);
              clearFieldError("currentPassword");
            }}
            aria-invalid={Boolean(fieldErrors.currentPassword)}
          />
          {fieldErrors.currentPassword ? (
            <p role="alert" className="text-preset-5 text-red">
              {fieldErrors.currentPassword}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-space-200 sm:grid-cols-2">
          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="new-password-input"
              className="text-preset-5-bold text-grey-500"
            >
              New Password
            </label>
            <Input
              id="new-password-input"
              type="password"
              autoComplete="new-password"
              disabled={profile.isDemoAccount || isPending}
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                clearFieldError("newPassword");
              }}
              aria-invalid={Boolean(fieldErrors.newPassword)}
            />
            {fieldErrors.newPassword ? (
              <p role="alert" className="text-preset-5 text-red">
                {fieldErrors.newPassword}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="confirm-password-input"
              className="text-preset-5-bold text-grey-500"
            >
              Confirm New Password
            </label>
            <Input
              id="confirm-password-input"
              type="password"
              autoComplete="new-password"
              disabled={profile.isDemoAccount || isPending}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                clearFieldError("confirmPassword");
              }}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
            />
            {fieldErrors.confirmPassword ? (
              <p role="alert" className="text-preset-5 text-red">
                {fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>
        </div>

            <div className="flex justify-end pt-space-100">
              <button
                type="submit"
                disabled={profile.isDemoAccount || isPending}
                className="inline-flex h-[48px] items-center justify-center rounded-lg bg-grey-900 px-space-300 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
