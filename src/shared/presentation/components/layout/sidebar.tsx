"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/presentation/lib/utils";
import { UserAvatar } from "@/shared/presentation/components/ui/user-avatar";
import { NAV_ITEMS, isNavItemActive } from "./nav-items";
import { NavIcon } from "./nav-icon";

export interface NavUserSummary {
  readonly name: string;
  readonly image?: string | null;
}

export function Sidebar({
  user,
  alertsSlot,
}: {
  user?: NavUserSummary;
  alertsSlot?: ReactNode;
} = {}) {
  const pathname = usePathname();
  const [isMinimized, setIsMinimized] = useState(false);

  return (
    <aside
      aria-label="Primary sidebar"
      data-minimized={isMinimized ? "true" : "false"}
      className={cn(
        "group/sidebar hidden lg:flex lg:flex-col shrink-0 sticky top-0 z-30 h-screen bg-sidebar text-sidebar-foreground rounded-r-2xl pb-space-300 gap-space-300 overflow-x-clip transition-[width] duration-200 ease-in-out",
        isMinimized ? "w-[88px]" : "w-[300px]"
      )}
    >
      {/* Brand Logo */}
      <div
        className={cn(
          "flex flex-col justify-center shrink-0 py-space-500",
          isMinimized ? "items-center px-0" : "items-start px-space-400"
        )}
      >
        <Link
          href="/"
          aria-label="Finance home"
          className="inline-flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
        >
          {isMinimized ? (
            <Image
              src="/assets/images/logo-small.svg"
              alt="finance"
              width={13}
              height={22}
              priority
              className="h-[21.44px] w-[12.48px] shrink-0"
            />
          ) : (
            <Image
              src="/assets/images/logo-large.svg"
              alt="finance"
              width={122}
              height={22}
              priority
              className="h-[21.76px] w-[121.454px] shrink-0"
            />
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Main navigation"
        className={cn(
          "flex flex-1 flex-col gap-space-50",
          isMinimized ? "pr-space-100" : "pr-space-300"
        )}
      >
        <ul className="flex flex-col gap-space-50">
          {NAV_ITEMS.map((item) => {
            const active = isNavItemActive(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={isMinimized ? item.label : undefined}
                  title={isMinimized ? item.label : undefined}
                  className={cn(
                    "group flex h-[56px] items-center gap-space-200 rounded-r-xl border-l-4 pl-[28px] py-space-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
                    isMinimized ? "pr-0" : "pr-space-400",
                    active
                      ? "bg-sidebar-accent border-sidebar-primary text-sidebar-accent-foreground"
                      : "border-transparent text-sidebar-foreground hover:text-white"
                  )}
                >
                  <NavIcon
                    src={item.iconSrc}
                    className={cn(
                      "transition-colors",
                      active
                        ? "text-sidebar-primary"
                        : "text-sidebar-foreground group-hover:text-white"
                    )}
                  />
                  {!isMinimized && (
                    <span className="text-preset-3 truncate">{item.label}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer Actions: Alerts, Profile & Minimize / Expand Toggle */}
      <div
        className={cn(
          "mt-auto flex flex-col gap-space-50",
          isMinimized ? "pr-space-100" : "pr-space-300"
        )}
      >
        {alertsSlot}
        <Link
          href="/profile"
          aria-current={isNavItemActive(pathname, "/profile") ? "page" : undefined}
          aria-label={isMinimized ? `${user?.name ?? "Profile"} — Profile` : undefined}
          title={isMinimized ? `${user?.name ?? "Profile"} — Profile` : undefined}
          className={cn(
            "group flex h-[56px] items-center gap-space-200 rounded-r-xl border-l-4 pl-[24px] py-space-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
            isMinimized ? "pr-0" : "pr-space-400",
            isNavItemActive(pathname, "/profile")
              ? "bg-sidebar-accent border-sidebar-primary text-sidebar-accent-foreground"
              : "border-transparent text-sidebar-foreground hover:text-white"
          )}
        >
          <UserAvatar
            name={user?.name ?? "User"}
            image={user?.image}
            size="md"
            className={cn(
              isNavItemActive(pathname, "/profile")
                ? "ring-2 ring-sidebar-primary"
                : "ring-1 ring-white/25"
            )}
          />
          {!isMinimized && (
            <span className="text-preset-3 truncate">
              {user?.name ?? "Profile"}
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setIsMinimized((prev) => !prev)}
          aria-expanded={!isMinimized}
          aria-label={isMinimized ? "Expand navigation menu" : "Minimize navigation menu"}
          title={isMinimized ? "Expand Menu" : "Minimize Menu"}
          className={cn(
            "group flex h-[56px] w-full cursor-pointer items-center gap-space-200 rounded-r-xl pl-space-400 py-space-200 text-sidebar-foreground transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
            isMinimized ? "pr-0" : "pr-space-400"
          )}
        >
          <NavIcon
            src="/assets/icons/icon-minimize-menu.svg"
            className={cn(
              "text-sidebar-foreground transition-transform duration-200 group-hover:text-white",
              isMinimized && "rotate-180"
            )}
          />
          {!isMinimized && (
            <span className="text-preset-3 whitespace-nowrap">Minimize Menu</span>
          )}
        </button>
      </div>
    </aside>
  );
}
