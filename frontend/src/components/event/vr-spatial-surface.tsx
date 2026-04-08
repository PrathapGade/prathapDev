import { cn } from '@/lib/cn';

/** Floating “holographic” panel frame — corner brackets + optional glow. */
export function VrSpatialSurface({
  children,
  className,
  corners = true,
}: {
  children: React.ReactNode;
  className?: string;
  corners?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-vr bg-white/72 shadow-vr-panel backdrop-blur-md',
        className
      )}
    >
      {corners ? (
        <>
          <span
            className="pointer-events-none absolute left-3 top-3 z-[1] h-6 w-6 border-l-2 border-t-2 border-[color:var(--vr-line-strong)]"
            aria-hidden
          />
          <span
            className="pointer-events-none absolute right-3 top-3 z-[1] h-6 w-6 border-r-2 border-t-2 border-[color:var(--vr-line-strong)]"
            aria-hidden
          />
          <span
            className="pointer-events-none absolute bottom-3 left-3 z-[1] h-6 w-6 border-b-2 border-l-2 border-[color:var(--vr-line)]"
            aria-hidden
          />
          <span
            className="pointer-events-none absolute bottom-3 right-3 z-[1] h-6 w-6 border-b-2 border-r-2 border-[color:var(--vr-line)]"
            aria-hidden
          />
        </>
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.5)_0%,transparent_42%,color-mix(in_srgb,var(--accent)_6%,transparent)_100%)]" />
      {children}
    </div>
  );
}
