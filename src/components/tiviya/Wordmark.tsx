import { cn } from "@/lib/utils";

/**
 * TiViya wordmark — the T and the V carry the gold brand accent, the rest of
 * the letters follow the current text colour so the mark works on any surface.
 * The whole mark sits on a slight slant so it reads as a logo, not plain text.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block -skew-x-6 italic font-bold tracking-tight [text-rendering:optimizeLegibility]",
        className,
      )}
    >
      <span className="text-gold">T</span>
      <span>i</span>
      <span className="text-gold">V</span>
      <span>iya</span>
    </span>
  );
}
