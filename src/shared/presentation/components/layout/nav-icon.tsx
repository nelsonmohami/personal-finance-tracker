import { cn } from "@/shared/presentation/lib/utils";

interface NavIconProps {
  src: string;
  className?: string;
}

export function NavIcon({ src, className }: NavIconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-6 shrink-0 bg-current", className)}
      style={{
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        maskSize: "24px 24px",
        WebkitMaskSize: "24px 24px",
      }}
    />
  );
}
