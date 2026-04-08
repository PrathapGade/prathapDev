import { cn } from '@/lib/cn';

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  variant?: 'default' | 'soft' | 'raised' | 'spatial';
};

export function Card({ className, variant = 'default', ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-[var(--card)] p-6',
        variant === 'default' && 'ring-surface shadow-elevated',
        variant === 'soft' && 'border border-[var(--border-subtle)] bg-[var(--background-paper)]/90 shadow-sm shadow-zinc-950/[0.03]',
        variant === 'raised' && 'ring-surface shadow-elevated transition-shadow duration-300 hover:shadow-lg hover:shadow-zinc-950/[0.08]',
        variant === 'spatial' &&
          'border border-vr-strong bg-gradient-to-br from-[color-mix(in_srgb,var(--accent)_5%,white)] to-white/72 shadow-vr-panel backdrop-blur-md transition-[box-shadow,transform] duration-300 ring-1 ring-white/40 hover:shadow-[0_0_48px_-10px_color-mix(in_srgb,var(--accent)_32%,transparent),0_24px_56px_-24px_rgba(15,23,42,0.22)]',
        className
      )}
      {...props}
    />
  );
}
