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
        "flex min-h-[38px] flex-wrap items-center justify-between gap-space-200 md:min-h-[56px]",
        className,
      )}
    >
      <h1 className="text-preset-1 text-grey-900">{title}</h1>
      {action ? (
        <div className="min-w-0 max-w-full has-[[role=group]]:w-full sm:shrink-0 sm:has-[[role=group]]:w-auto">
          {action}
        </div>
      ) : null}
    </header>
  );
}
