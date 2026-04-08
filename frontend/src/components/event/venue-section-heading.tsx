import Link from 'next/link';

export function VenueSectionHeading(props: { kicker: string; title: string; description?: string }) {
  return (
    <div className="space-y-2">
      <p className="vr-hud-pill w-fit border-[color-mix(in_srgb,var(--accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,white)] text-[color-mix(in_srgb,var(--accent)_90%,#0e7490)]">
        {props.kicker}
      </p>
      <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.8)] sm:text-3xl">
        {props.title}
      </h2>
      {props.description ? (
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-600">{props.description}</p>
      ) : null}
    </div>
  );
}

/** Page title strip for zone / room / booth / program views — VR HUD styling. */
export function VenueSpatialPageHeader(props: {
  sectorLabel: string;
  title: string;
  description?: string | null;
  meta?: string | null;
  back?: { label: string; href: string };
}) {
  return (
    <header className="space-y-5">
      {props.back ? (
        <Link
          href={props.back.href}
          className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-vr-label-muted transition hover:text-[var(--accent)]"
        >
          <span aria-hidden className="text-[var(--accent)]">
            ◂
          </span>
          {props.back.label}
        </Link>
      ) : null}
      <div className="relative overflow-hidden rounded-2xl border border-vr bg-white/65 p-6 shadow-vr-panel backdrop-blur-md sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_100%_0%,color-mix(in_srgb,var(--accent)_12%,transparent),transparent_50%)]" />
        <span
          className="pointer-events-none absolute left-4 top-4 h-5 w-5 border-l-2 border-t-2 border-[color:var(--vr-line-strong)]"
          aria-hidden
        />
        <span
          className="pointer-events-none absolute right-4 top-4 h-5 w-5 border-r-2 border-t-2 border-[color:var(--vr-line-strong)]"
          aria-hidden
        />
        <div className="relative">
          <p className="vr-hud-pill w-fit border-[color-mix(in_srgb,var(--accent)_30%,transparent)] bg-[color-mix(in_srgb,var(--accent)_8%,white)] text-[color-mix(in_srgb,var(--accent)_85%,#0e7490)]">
            {props.sectorLabel}
          </p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">{props.title}</h1>
          {props.meta ? <p className="mt-2 font-mono text-xs text-zinc-500">{props.meta}</p> : null}
          {props.description ? <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600">{props.description}</p> : null}
        </div>
      </div>
    </header>
  );
}
