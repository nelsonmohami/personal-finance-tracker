import type { Metadata } from "next";
import { getContainer } from "@/infrastructure/container";
import { SignupForm } from "@/features/identity/presentation";

export const metadata: Metadata = {
  title: "Sign Up | Personal Finance Tracker",
  description: "Create a Personal Finance Tracker account.",
};

export default function SignupPage() {
  return <SignupForm isGoogleAuthEnabled={getContainer().isGoogleAuthEnabled} />;
}
