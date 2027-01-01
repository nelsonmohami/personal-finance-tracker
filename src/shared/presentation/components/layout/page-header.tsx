import type { ReactNode } from "react";
import { cn } from "@/shared/presentation/lib/utils";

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
      <h1 className="text-preset-1 text-grey-900">{title}</h1>
      {action ? (
        <div className="min-w-0 sm:shrink-0">{action}</div>
      ) : null}
    </header>
  );
}
