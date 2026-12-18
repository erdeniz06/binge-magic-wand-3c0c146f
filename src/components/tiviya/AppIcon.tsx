import { cn } from "@/lib/utils";

export function AppIcon({ className }: { className?: string }) {
  return (
    <img
      src="/favicon.svg"
      alt="TiViya television icon"
      width={64}
      height={64}
      className={cn("shrink-0", className)}
    />
  );
}