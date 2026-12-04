import { cn } from "@/lib/utils";

/**
 * TiViya wordmark — the T and the V carry the gold brand accent, the rest of
 * the letters follow the current text colour so the mark works on any surface.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-bold tracking-tight", className)}>
      <span className="text-gold">T</span>
      <span>i</span>
      <span className="text-gold">V</span>
      <span>iya</span>
    </span>
  );
}
