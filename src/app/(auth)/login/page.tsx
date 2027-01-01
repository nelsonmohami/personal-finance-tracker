import { Suspense } from "react";
import type { Metadata } from "next";
import { getContainer } from "@/infrastructure/container";
import { LoginForm } from "@/features/identity/presentation";

export const metadata: Metadata = {
  title: "Login | Personal Finance Tracker",
  description: "Log in to manage your personal finances.",
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function mapOAuthError(errorCode: string | undefined): string | null {
  if (!errorCode) {
    return null;
  }
  if (errorCode === "access_denied") {
    return "Google sign-in was cancelled. You can try again or log in with email and password.";
  }
  return "Google sign-in could not be completed. Please try again or use email and password.";
}

async function LoginContent({
  searchParams,
  isGoogleAuthEnabled,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  isGoogleAuthEnabled: boolean;
}) {
  const resolved = await searchParams;
  const rawError = Array.isArray(resolved.error)
    ? resolved.error[0]
    : resolved.error;

  return (
    <LoginForm
      isGoogleAuthEnabled={isGoogleAuthEnabled}
      initialError={mapOAuthError(rawError)}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  const isGoogleAuthEnabled = getContainer().isGoogleAuthEnabled;

  return (
    <Suspense
      fallback={<LoginForm isGoogleAuthEnabled={isGoogleAuthEnabled} />}
    >
      <LoginContent
        searchParams={searchParams}
        isGoogleAuthEnabled={isGoogleAuthEnabled}
      />
    </Suspense>
  );
}
