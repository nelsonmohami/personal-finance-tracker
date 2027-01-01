import type { ReactNode } from "react";
import { cn } from "@/shared/presentation/lib/utils";
import { MobileAlertsHeaderSlot } from "./mobile-alerts-context";

interface PageHeaderProps {
  title: string;
  action?: ReactNode;
  className?: string;
}

export function PageHeader({ title, action, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex min-h-[38px] flex-col items-stretch justify-between gap-space-200 sm:flex-row sm:items-center md:min-h-[56px]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-space-150 sm:justify-start">
        <h1 className="text-preset-1 text-grey-900">{title}</h1>
        <MobileAlertsHeaderSlot />
      </div>
      {action ? (
        <div className="min-w-0 sm:shrink-0">{action}</div>
      ) : null}
    </header>
  );
}
