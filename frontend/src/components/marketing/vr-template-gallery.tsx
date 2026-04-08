import Image from 'next/image';
import { VR_TEMPLATE_REFERENCE_ITEMS } from '@/lib/vr-template-references';

export function VrTemplateGallery() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {VR_TEMPLATE_REFERENCE_ITEMS.map((t, i) => (
        <article
          key={t.id}
          className="flex flex-col overflow-hidden rounded-2xl border border-vr-strong bg-gradient-to-b from-white to-[color-mix(in_srgb,var(--accent)_3%,white)] shadow-md transition-shadow hover:shadow-lg"
        >
          <div className="relative aspect-[4/3] w-full border-b border-vr-soft bg-zinc-100">
            <Image
              src={t.src}
              alt={t.title}
              fill
              className="object-cover object-center"
              sizes="(max-width: 768px) 100vw, 33vw"
              priority={i === 0}
            />
            <span className="bg-vr-pill absolute left-2 top-2 z-[1] rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-vr-label shadow-sm backdrop-blur-sm">
              VR reference
            </span>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h3 className="font-display text-lg font-bold text-zinc-900">{t.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600">{t.caption}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
