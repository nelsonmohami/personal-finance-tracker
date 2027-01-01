"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/presentation/lib/utils";
import { UserAvatar } from "@/shared/presentation/components/ui/user-avatar";
import { isNavItemActive } from "./nav-items";
import type { NavUserSummary } from "./sidebar";

export interface MobileTopBarProps {
  readonly user?: NavUserSummary;
  readonly alertsSlot?: ReactNode;
}

export function MobileTopBar({ user, alertsSlot }: MobileTopBarProps) {
  const pathname = usePathname();
  const isProfilePage = isNavItemActive(pathname, "/profile");

  return (
    <header
      aria-label="Mobile navigation header"
      className="sticky top-0 z-30 flex h-[56px] shrink-0 items-center justify-between rounded-b-lg bg-sidebar px-space-200 text-sidebar-foreground md:px-space-300 lg:hidden"
    >
      <Link
        href="/"
        aria-label="Finance home"
        className="inline-flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
      >
        <Image
          src="/assets/images/logo-large.svg"
          alt="finance"
          width={122}
          height={22}
          priority
          className="h-[19px] w-auto shrink-0"
        />
      </Link>

      <div className="flex items-center gap-space-150">
        {!isProfilePage ? alertsSlot : null}
        <Link
          href="/profile"
          aria-current={isProfilePage ? "page" : undefined}
          aria-label={`${user?.name ?? "Profile"} — Profile`}
          title={user?.name ?? "Profile"}
          className="inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
        >
          <UserAvatar
            name={user?.name ?? "User"}
            image={user?.image}
            size="sm"
            className={cn(
              "transition-shadow",
              isProfilePage
                ? "ring-2 ring-sidebar-primary"
                : "ring-1 ring-white/25 hover:ring-white/60",
            )}
          />
        </Link>
      </div>
    </header>
  );
}
