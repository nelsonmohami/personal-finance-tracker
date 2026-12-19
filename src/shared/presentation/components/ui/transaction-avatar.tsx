"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/presentation/components/ui/avatar";
import { cn } from "@/shared/presentation/lib/utils";

const AVATAR_BG_CLASSES = [
  "bg-green text-white",
  "bg-cyan text-grey-900",
  "bg-navy text-white",
  "bg-purple text-white",
  "bg-turquoise text-white",
  "bg-blue text-white",
  "bg-army-green text-white",
  "bg-brown text-white",
  "bg-magenta text-white",
  "bg-orange text-white",
] as const;

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function getColorClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_BG_CLASSES[hash % AVATAR_BG_CLASSES.length]!;
}

export interface TransactionAvatarProps {
  readonly src?: string;
  readonly name: string;
  readonly size?: "sm" | "md";
  readonly className?: string;
}

export function TransactionAvatar({
  src,
  name,
  size = "md",
  className,
}: TransactionAvatarProps) {
  const trimmedSrc = src?.trim() ?? "";

  return (
    <Avatar
      aria-hidden="true"
      size={size === "sm" ? "default" : "lg"}
      className={cn("after:border-0", className)}
    >
      {trimmedSrc.length > 0 && <AvatarImage src={trimmedSrc} alt="" />}
      <AvatarFallback
        className={cn(
          size === "sm" ? "text-preset-5-bold" : "text-preset-4-bold",
          getColorClass(name),
        )}
      >
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
