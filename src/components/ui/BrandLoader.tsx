interface BrandLoaderProps {
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZE_MAP = {
  sm: { ring: "h-10 w-10", inner: "h-6 w-6", dot: "h-2 w-2", text: "text-xs" },
  md: { ring: "h-14 w-14", inner: "h-9 w-9", dot: "h-2.5 w-2.5", text: "text-sm" },
  lg: { ring: "h-20 w-20", inner: "h-12 w-12", dot: "h-3 w-3", text: "text-sm" },
};

/**
 * Custom branded circular loader for Anamika Garments using a dual-arc
 * rotating ring in the store's maroon and gold theme tokens.
 */
export function BrandLoader({
  label = "Loading...",
  sublabel,
  fullScreen = false,
  size = "md",
}: BrandLoaderProps) {
  const s = SIZE_MAP[size];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={
        fullScreen
          ? "fixed inset-0 z-[90] flex flex-col items-center justify-center bg-brand-bg/85 backdrop-blur-sm"
          : "flex min-h-[55vh] w-full flex-col items-center justify-center px-4 py-16"
      }
    >
      <div className="relative flex items-center justify-center">
        {/* Soft outer ambient halo */}
        <span
          aria-hidden="true"
          className={`${s.ring} absolute rounded-full border-[3px] border-brand-primary/15`}
        />
        {/* Primary spinning arc */}
        <span
          aria-hidden="true"
          className={`${s.ring} animate-spin rounded-full border-[3px] border-transparent border-t-brand-primary border-r-brand-secondary`}
          style={{ animationDuration: "0.9s" }}
        />
        {/* Counter-rotating inner accent ring */}
        <span
          aria-hidden="true"
          className={`${s.inner} absolute animate-spin rounded-full border-2 border-transparent border-b-brand-accent`}
          style={{ animationDuration: "1.4s", animationDirection: "reverse" }}
        />
        {/* Subtle pulsing brand dot */}
        <span
          aria-hidden="true"
          className={`${s.dot} absolute animate-pulse rounded-full bg-brand-primary`}
        />
      </div>

      {label && (
        <p className={`mt-4 font-heading font-semibold tracking-wide text-brand-primary ${s.text}`}>
          {label}
        </p>
      )}
      {sublabel && (
        <p className="mt-1 text-xs text-brand-muted">{sublabel}</p>
      )}
      <span className="sr-only">{label}</span>
    </div>
  );
}
