export interface NavItem {
  readonly label: string;
  readonly href: string;
  readonly iconSrc: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Overview",
    href: "/",
    iconSrc: "/images/icon-nav-overview.svg",
  },
  {
    label: "Transactions",
    href: "/transactions",
    iconSrc: "/images/icon-nav-transactions.svg",
  },
  {
    label: "Budgets",
    href: "/budgets",
    iconSrc: "/images/icon-nav-budgets.svg",
  },
  {
    label: "Pots",
    href: "/pots",
    iconSrc: "/images/icon-nav-pots.svg",
  },
  {
    label: "Recurring bills",
    href: "/recurring-bills",
    iconSrc: "/images/icon-nav-recurring-bills.svg",
  },
] as const;

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
