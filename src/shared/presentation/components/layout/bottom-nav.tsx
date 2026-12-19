"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/presentation/lib/utils";
import { UserAvatar } from "@/shared/presentation/components/ui/user-avatar";
import { NAV_ITEMS, isNavItemActive } from "./nav-items";
import { NavIcon } from "./nav-icon";
import type { NavUserSummary } from "./sidebar";

export function BottomNav({ user }: { user?: NavUserSummary } = {}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 h-[52px] md:h-[74px] bg-sidebar text-sidebar-foreground rounded-t-lg px-space-200 md:px-space-500 pt-space-100 lg:hidden"
    >
      <ul className="grid h-full grid-cols-6 items-stretch">
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item.href);

          return (
            <li key={item.href} className="flex justify-center">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex h-full w-full max-w-[104px] flex-col items-center justify-center gap-space-50 rounded-t-lg border-b-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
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
                <span className="sr-only md:not-sr-only md:text-preset-5-bold md:whitespace-nowrap">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
        <li className="flex justify-center">
          <Link
            href="/profile"
            aria-current={
              isNavItemActive(pathname, "/profile") ? "page" : undefined
            }
            aria-label={`${user?.name ?? "Profile"} — Profile`}
            className={cn(
              "group flex h-full w-full max-w-[104px] flex-col items-center justify-center gap-space-50 rounded-t-lg border-b-4 px-space-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset",
              isNavItemActive(pathname, "/profile")
                ? "bg-sidebar-accent border-sidebar-primary text-sidebar-accent-foreground"
                : "border-transparent text-sidebar-foreground hover:text-white"
            )}
          >
            <UserAvatar
              name={user?.name ?? "User"}
              image={user?.image}
              size="sm"
              className={cn(
                isNavItemActive(pathname, "/profile")
                  ? "ring-2 ring-sidebar-primary"
                  : "ring-1 ring-white/25"
              )}
            />
            <span className="sr-only md:not-sr-only md:max-w-full md:truncate md:text-preset-5-bold">
              {user?.name ?? "Profile"}
            </span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
