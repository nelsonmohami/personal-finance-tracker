"use client";

import { createContext, useContext, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const MobileAlertsContext = createContext<ReactNode>(null);

export function MobileAlertsProvider({
  slot,
  children,
}: {
  readonly slot: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <MobileAlertsContext.Provider value={slot}>
      {children}
    </MobileAlertsContext.Provider>
  );
}

export function MobileAlertsHeaderSlot() {
  const pathname = usePathname();
  const slot = useContext(MobileAlertsContext);

  if (!slot || pathname === "/profile" || pathname.startsWith("/profile/")) {
    return null;
  }

  return <div className="shrink-0 lg:hidden">{slot}</div>;
}
