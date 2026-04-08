import type { ButtonHTMLAttributes, ReactNode } from 'react';
import Link, { type LinkProps } from 'next/link';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'onDark' | 'outlineOnDark';

/** Shared look for `<button>` and `ButtonLink` (`<a>`). */
export function buttonVisualClass(variant: ButtonVariant = 'primary', className?: string) {
  return cn(
    'inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold tracking-tight transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
    variant === 'primary' &&
      'bg-[var(--primary)] text-white shadow-sm shadow-zinc-950/10 hover:bg-[var(--primary-hover)] hover:shadow-md focus-visible:outline-[var(--primary)] active:translate-y-px',
    variant === 'secondary' && 'bg-zinc-900 text-white shadow-sm hover:bg-zinc-800',
    variant === 'outline' &&
      'border border-[var(--border-subtle)] bg-white/90 text-zinc-900 shadow-sm hover:border-zinc-300 hover:bg-white',
    variant === 'ghost' && 'text-zinc-700 hover:bg-zinc-900/[0.04]',
    variant === 'onDark' &&
      'bg-white text-zinc-900 shadow-lg shadow-black/20 hover:bg-zinc-100 focus-visible:outline-white active:translate-y-px',
    variant === 'outlineOnDark' &&
      'border border-white/35 bg-white/5 text-white shadow-sm backdrop-blur-sm hover:border-white/55 hover:bg-white/10 focus-visible:outline-white',
    className
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

export function Button({ className, variant = 'primary', ...props }: Props) {
  return (
    <button
      className={cn(buttonVisualClass(variant), 'disabled:pointer-events-none disabled:opacity-50', className)}
      {...props}
    />
  );
}

/** Use instead of `<Link><Button /></Link>` (invalid HTML / flaky navigation). */
export function ButtonLink({
  href,
  variant = 'primary',
  className,
  children,
  prefetch,
  replace,
  scroll = true,
}: {
  href: string;
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
  prefetch?: LinkProps['prefetch'];
  replace?: boolean;
  /** Scroll to top after navigation (default true). */
  scroll?: boolean;
}) {
  return (
    <Link href={href} prefetch={prefetch} replace={replace} scroll={scroll} className={buttonVisualClass(variant, className)}>
      {children}
    </Link>
  );
}
