"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/presentation/lib/utils";
import { Button } from "./button";

export interface PageActionButtonProps
  extends Omit<ComponentProps<"button">, "children"> {
  readonly icon: ReactNode;
  readonly label: string;
  readonly variant?: "primary" | "outline";
  readonly iconOnlyOnMobile?: boolean;
}

export function PageActionButton({
  icon,
  label,
  variant = "primary",
  iconOnlyOnMobile = true,
  className,
  ...props
}: PageActionButtonProps) {
  return (
    <Button
      type="button"
      variant={variant === "primary" ? "default" : "outline"}
      aria-label={label}
      title={label}
      className={cn(
        "h-[45px] shrink-0 rounded-lg text-preset-4-bold transition-colors focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2",
        variant === "primary"
          ? "bg-grey-900 text-white hover:bg-grey-500"
          : "border-beige-500 bg-white text-grey-900 hover:border-grey-900 hover:bg-beige-100/60",
        iconOnlyOnMobile
          ? "w-[45px] px-0 sm:w-auto sm:gap-space-100 sm:px-space-200"
          : "gap-space-100 px-space-200",
        className,
      )}
      {...props}
    >
      <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
        {icon}
      </span>
      <span className={iconOnlyOnMobile ? "hidden sm:inline" : undefined}>
        {label}
      </span>
    </Button>
  );
}
