import type { Metadata } from "next";
import { SignupForm } from "@/features/identity/presentation";

export const metadata: Metadata = {
  title: "Sign Up | Personal Finance Tracker",
  description: "Create a Personal Finance Tracker account.",
};

export default function SignupPage() {
  return <SignupForm />;
}
