"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { cn } from "@/shared/presentation/lib/utils";
import { logoutAction } from "../actions/auth.actions";

export interface LogoutButtonProps {
  readonly variant: "sidebar" | "bottom-nav";
}

export function LogoutButton({ variant }: LogoutButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleLogout = () => {
    startTransition(async () => {
      await logoutAction();
    });
  };

  if (variant === "bottom-nav") {
    return (
      <button
        type="button"
        onClick={handleLogout}
        disabled={isPending}
        aria-label="Log out"
        title="Log out"
        className="group flex h-full w-full max-w-[104px] cursor-pointer flex-col items-center justify-center gap-space-50 rounded-t-lg border-b-4 border-transparent text-sidebar-foreground transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset disabled:opacity-60"
      >
        <LogOut className="size-5 shrink-0 text-sidebar-foreground transition-colors group-hover:text-white" />
        <span className="sr-only md:not-sr-only md:text-preset-5-bold md:whitespace-nowrap">
          {isPending ? "Signing out" : "Logout"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isPending}
      aria-label="Log out"
      title="Log out"
      className={cn(
        "group flex h-[56px] w-full cursor-pointer items-center gap-space-200 rounded-r-xl pl-space-400 pr-space-400 py-space-200 text-sidebar-foreground transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset disabled:opacity-60",
        "group-data-[minimized=true]/sidebar:pr-0",
      )}
    >
      <LogOut className="size-5 shrink-0 text-sidebar-foreground transition-colors group-hover:text-white" />
      <span className="text-preset-3 whitespace-nowrap group-data-[minimized=true]/sidebar:hidden">
        {isPending ? "Logging out..." : "Logout"}
      </span>
    </button>
  );
}
