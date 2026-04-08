'use client';

import type { SpatialSpace } from './types';

function ExpoCompass() {
  return (
    <div
      className="pointer-events-none absolute right-6 top-[4.5rem] z-20 hidden h-12 w-12 md:block"
      aria-hidden
    >
      <svg viewBox="0 0 48 48" fill="none" className="h-full w-full">
        <circle cx="24" cy="24" r="22" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        <text
          x="24"
          y="9"
          textAnchor="middle"
          fill="rgba(196,181,253,0.95)"
          fontSize="8"
          className="font-ev-display font-bold"
        >
          N
        </text>
        <text x="40" y="27" textAnchor="middle" fill="rgba(107,122,153,0.7)" fontSize="7" className="font-ev-display">
          E
        </text>
        <text x="24" y="44" textAnchor="middle" fill="rgba(107,122,153,0.7)" fontSize="7" className="font-ev-display">
          S
        </text>
        <text x="8" y="27" textAnchor="middle" fill="rgba(107,122,153,0.7)" fontSize="7" className="font-ev-display">
          W
        </text>
        <g className="spatial-compass-needle">
          <polygon points="24,6 26,24 24,22 22,24" fill="#c4b5fd" />
          <polygon points="24,42 26,24 24,26 22,24" fill="rgba(107,122,153,0.5)" />
        </g>
      </svg>
    </div>
  );
}

/** Minimal chrome: optional compass only (no bottom copy panel — zoom lives on the canvas). */
export function SpatialViewHud(props: { space: SpatialSpace; mobile: boolean; expoverse?: boolean }) {
  void props.space;
  if (props.mobile) return null;
  if (props.expoverse) {
    return <ExpoCompass />;
  }
  return null;
}
