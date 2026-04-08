'use client';

import dynamic from 'next/dynamic';

const LandingHero3D = dynamic(() => import('./landing-webgl').then((m) => m.LandingHero3D), {
  ssr: false,
  loading: () => (
    <div
      className="flex h-[min(440px,58vw)] min-h-[280px] w-full items-center justify-center rounded-2xl border border-zinc-200 bg-gradient-to-b from-slate-100 to-slate-50 text-sm text-zinc-500"
      aria-hidden
    >
      Loading 3D preview…
    </div>
  ),
});

export function LandingWebGlHero() {
  return <LandingHero3D />;
}
