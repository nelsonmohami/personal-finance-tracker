export interface NavItem {
  readonly label: string;
  readonly href: string;
  readonly iconSrc: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Overview",
    href: "/",
    iconSrc: "/assets/icons/icon-nav-overview.svg",
  },
  {
    label: "Transactions",
    href: "/transactions",
    iconSrc: "/assets/icons/icon-nav-transactions.svg",
  },
  {
    label: "Budgets",
    href: "/budgets",
    iconSrc: "/assets/icons/icon-nav-budgets.svg",
  },
  {
    label: "Pots",
    href: "/pots",
    iconSrc: "/assets/icons/icon-nav-pots.svg",
  },
  {
    label: "Recurring bills",
    href: "/recurring-bills",
    iconSrc: "/assets/icons/icon-nav-recurring-bills.svg",
  },
] as const;

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
