import Link from 'next/link';
import { cn } from '@/lib/cn';

export type BreadcrumbItem = { label: string; href?: string };

export function EventBreadcrumb(props: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        'rounded-lg border border-vr-soft bg-white/50 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-500 backdrop-blur-sm',
        props.className
      )}
    >
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {props.items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-2">
            {i > 0 ? (
              <span aria-hidden className="select-none text-vr-label-muted">
                ›
              </span>
            ) : null}
            <span className="min-w-0 truncate">
              {item.href ? (
                <Link href={item.href} className="font-semibold text-vr-label hover:text-[var(--accent)]">
                  {item.label}
                </Link>
              ) : (
                <span className="font-bold text-zinc-800">{item.label}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
