'use client';

import { Html } from '@react-three/drei';

function truncate(s: string, max: number) {
  const t = s.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

/** Title on kiosk — HTML overlay so clicks pass through to the plinth mesh behind. */
export function KioskSignText({ text }: { text: string }) {
  const line = truncate(text, 26);
  return (
    <Html
      transform
      distanceFactor={6}
      position={[0, 1.42, 0.09]}
      style={{ pointerEvents: 'none' }}
      center
    >
      <div className="w-[120px] text-center font-sans text-[11px] font-bold leading-tight tracking-wide text-slate-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {line}
      </div>
    </Html>
  );
}
