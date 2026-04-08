import { Card } from '@/components/ui/card';

type Section = {
  id: number;
  section_type: string;
  title: string | null;
  subtitle: string | null;
  config_json: unknown;
};

function asObj(v: unknown): Record<string, unknown> | null {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>;
  return null;
}

export function SectionRenderer({ sections }: { sections: Section[] }) {
  return (
    <div className="space-y-8">
      {sections.map((s) => {
        const cfg = asObj(s.config_json);
        if (s.section_type === 'HERO') {
          return (
            <Card key={s.id} variant="spatial" className="p-8 sm:p-10">
              <h1 className="font-serif text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">{s.title}</h1>
              {s.subtitle ? <p className="mt-4 max-w-3xl text-lg leading-relaxed text-zinc-600">{s.subtitle}</p> : null}
              {cfg?.ctaRegister ? (
                <p className="mt-6 text-sm text-zinc-500">Use the register button above to secure your spot.</p>
              ) : null}
            </Card>
          );
        }
        if (s.section_type === 'HIGHLIGHTS') {
          const items = Array.isArray(cfg?.items) ? (cfg?.items as string[]) : [];
          return (
            <Card key={s.id} variant="spatial" className="p-8 sm:p-10">
              <h2 className="font-serif text-2xl font-semibold text-zinc-950">{s.title}</h2>
              {s.subtitle ? <p className="mt-2 text-zinc-600">{s.subtitle}</p> : null}
              <ul className="mt-6 space-y-3 text-sm text-zinc-700">
                {items.map((it) => (
                  <li key={it} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden />
                    <span className="leading-relaxed">{it}</span>
                  </li>
                ))}
              </ul>
            </Card>
          );
        }
        if (s.section_type === 'LENDERS') {
          return (
            <Card key={s.id} variant="spatial" className="p-8 sm:p-10">
              <h2 className="font-serif text-2xl font-semibold text-zinc-950">{s.title}</h2>
              {s.subtitle ? <p className="mt-2 text-zinc-600">{s.subtitle}</p> : null}
              <p className="mt-4 text-sm leading-relaxed text-zinc-600">
                Explore lender booths inside the lobby — each partner page includes representatives, resources, and a secure lead form.
              </p>
            </Card>
          );
        }
        return (
          <Card key={s.id} variant="spatial" className="p-8 sm:p-10">
            <h2 className="font-serif text-xl font-semibold text-zinc-950">{s.title}</h2>
            {s.subtitle ? <p className="mt-2 text-zinc-600">{s.subtitle}</p> : null}
          </Card>
        );
      })}
    </div>
  );
}
