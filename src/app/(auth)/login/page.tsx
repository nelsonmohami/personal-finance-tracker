import type { Metadata } from "next";
import { LoginForm } from "@/features/identity/presentation";

export const metadata: Metadata = {
  title: "Login | Personal Finance Tracker",
  description: "Log in to manage your personal finances.",
};

export default function LoginPage() {
  return <LoginForm />;
}
