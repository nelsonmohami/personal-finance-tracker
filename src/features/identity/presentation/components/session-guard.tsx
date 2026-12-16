import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getContainer } from "@/infrastructure/container";

export async function SessionGuard({ children }: { children: ReactNode }) {
  const session = await getContainer().sessionService.getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  return <>{children}</>;
}

export async function GuestGuard({ children }: { children: ReactNode }) {
  const session = await getContainer().sessionService.getCurrentSession();
  if (session) {
    redirect("/");
  }

  return <>{children}</>;
}
