'use client';

/** SVG hero: modern exhibition hall perspective + welcoming robot (2D, matches spatial lobby greeter). */
export function SpatialWelcomeHeroVisual(props: { expoverse?: boolean }) {
  const ev = props.expoverse;
  const accent = ev ? '#c4b5fd' : '#38bdf8';
  const accent2 = ev ? '#a78bfa' : '#0ea5e9';
  const hall = ev ? '#111827' : '#0c1222';
  const glass = ev ? 'rgba(196,181,253,0.12)' : 'rgba(56,189,248,0.15)';
  const floor = ev ? '#1f2937' : '#1e293b';

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,300px)] shrink-0 lg:mx-0 lg:max-w-[340px]">
      <svg viewBox="0 0 340 300" className="h-auto w-full drop-shadow-[0_20px_50px_rgba(0,0,0,0.35)]" aria-hidden>
        <defs>
          <linearGradient id="whv-floor" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={floor} />
            <stop offset="100%" stopColor={ev ? '#0f172a' : '#020617'} />
          </linearGradient>
          <linearGradient id="whv-sky" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor={ev ? '#1a1030' : '#082f49'} />
            <stop offset="100%" stopColor={hall} />
          </linearGradient>
          <linearGradient id="whv-robot" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
        </defs>

        <path d="M0 120 L170 40 L340 120 L340 300 L0 300 Z" fill="url(#whv-sky)" />
        <ellipse cx="170" cy="118" rx="140" ry="28" fill={glass} opacity="0.9" />
        <path d="M0 175 L170 115 L340 175 L340 300 L0 300 Z" fill="url(#whv-floor)" />

        <g opacity="0.35" stroke={accent} strokeWidth="1" fill="none">
          <line x1="40" y1="175" x2="170" y2="125" />
          <line x1="170" y1="125" x2="300" y2="175" />
          <line x1="80" y1="195" x2="170" y2="155" />
          <line x1="170" y1="155" x2="260" y2="195" />
        </g>

        <rect x="118" y="72" width="104" height="56" rx="6" fill={ev ? 'rgba(15,23,42,0.85)' : 'rgba(15,23,42,0.75)'} stroke={accent} strokeWidth="1.5" opacity="0.95" />
        <rect x="128" y="82" width="84" height="28" rx="3" fill={accent2} opacity="0.35" />
        <text x="170" y="100" textAnchor="middle" fill={accent} fontSize="11" fontWeight="700" fontFamily="system-ui,sans-serif" letterSpacing="0.2em">
          EXHIBITION HALL
        </text>

        <ellipse cx="170" cy="248" rx="52" ry="10" fill="#000" opacity="0.25" />

        <g transform="translate(170, 198)">
          <ellipse cx="0" cy="44" rx="36" ry="8" fill="#64748b" />
          <rect x="-28" y="28" width="56" height="18" rx="4" fill="#94a3b8" />
          <rect x="-32" y="-8" width="64" height="38" rx="8" fill="url(#whv-robot)" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="-18" y="2" width="36" height="18" rx="2" fill={accent2} opacity="0.5" />
          <rect x="-22" y="-52" width="44" height="36" rx="10" fill="url(#whv-robot)" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="-14" y="-44" width="28" height="12" rx="2" fill="#020617" stroke={accent} strokeWidth="1" opacity="0.9" />
          <rect x="-12" y="-42" width="24" height="6" rx="1" fill={accent} opacity="0.85" />
          <line x1="0" y1="-56" x2="0" y2="-68" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="0" cy="-72" r="5" fill="#fbbf24" opacity="0.95" />
          <rect x="-38" y="-18" width="14" height="36" rx="4" fill="#cbd5e1" transform="rotate(-8 -31 0)" />
          <rect x="26" y="-32" width="14" height="34" rx="4" fill="#cbd5e1" transform="rotate(22 33 -16)" />
          <circle cx="38" cy="-48" r="6" fill={accent} opacity="0.9" />
        </g>
      </svg>
      <p
        className={`mt-2 text-center text-[10px] font-bold uppercase tracking-[0.2em] ${ev ? 'text-[var(--ev-muted)]' : 'text-slate-500'}`}
      >
        Your host in the exhibition hall
      </p>
    </div>
  );
}
