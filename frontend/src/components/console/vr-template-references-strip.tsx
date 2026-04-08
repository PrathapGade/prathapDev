'use client';

import Image from 'next/image';
import { VR_TEMPLATE_REFERENCE_ITEMS } from '@/lib/vr-template-references';

/** Target look for page templates tab — same art as marketing VR templates. */
export function VrTemplateReferencesStrip() {
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50/90 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-600">VR design references</p>
      <p className="mt-1 text-xs text-zinc-500">
        Target environment style for public venue pages and live shells (wireframe previews below are structural only).
      </p>
      <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
        {VR_TEMPLATE_REFERENCE_ITEMS.map((t) => (
          <div key={t.id} className="w-[9.5rem] shrink-0">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
              <Image
                src={t.src}
                alt={t.title}
                fill
                className="object-cover object-center"
                sizes="152px"
              />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold leading-tight text-zinc-800">{t.title}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
