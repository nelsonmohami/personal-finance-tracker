import { cn } from "@/shared/presentation/lib/utils";

const DEFAULT_AVATAR_HEX = "#201f24";

export function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function resolveAvatarBgHex(image?: string | null): string {
  if (image && image.startsWith("preset:#")) {
    return image.slice("preset:".length);
  }
  return DEFAULT_AVATAR_HEX;
}

export interface UserAvatarProps {
  readonly name: string;
  readonly image?: string | null;
  readonly size?: "sm" | "md" | "lg";
  readonly className?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "size-6 text-[10px] font-bold leading-none",
  md: "size-8 text-preset-5-bold leading-none",
  lg: "size-16 text-preset-2 leading-none",
};

export function UserAvatar({
  name,
  image,
  size = "md",
  className,
}: UserAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full text-white select-none transition-colors",
        SIZE_CLASSES[size],
        className,
      )}
      style={{ backgroundColor: resolveAvatarBgHex(image) }}
    >
      {getUserInitials(name)}
    </span>
  );
}
