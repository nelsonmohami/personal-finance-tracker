import * as React from "react";
import { cn } from "@/shared/presentation/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-[45px] min-w-0 w-full rounded-lg border border-beige-500 bg-white px-space-200 text-preset-4 text-grey-900 placeholder:text-beige-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-red",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
