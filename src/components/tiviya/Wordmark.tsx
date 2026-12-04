import { cn } from "@/lib/utils";

/**
 * TiViya wordmark — set in a flowing italic display face so the mark reads as a
 * logo rather than plain text. The T and the V carry the gold brand accent, the
 * rest of the letters follow the current text colour so the mark works on any
 * surface, and a thin gold swash sweeps underneath. Everything is sized in ems,
 * so callers only have to pick a font size (text-4xl, text-6xl, …).
 */
export function Wordmark({
  className,
  swash = true,
}: {
  className?: string;
  swash?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-block font-brand italic font-black leading-[0.86] tracking-[-0.02em] [font-variation-settings:'SOFT'_100,'WONK'_1] [text-rendering:optimizeLegibility]",
        className,
      )}
    >
      <span className="text-gold inline-block text-[1.18em] leading-[0.86] -mr-[0.015em]">T</span>
      <span>i</span>
      <span className="text-gold inline-block text-[1.18em] leading-[0.86] -mr-[0.015em]">V</span>
      <span>iya</span>
      {swash && (
        <svg
          viewBox="0 0 220 16"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-[0.34em] h-[0.13em] w-full text-gold/45"
        >
          <path
            d="M4 11 C 44 4, 92 14, 136 7 S 194 3, 216 8"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );
}
