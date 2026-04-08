'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { cn } from '@/lib/cn';
import { tenantThemeVars, themeFromTenant } from '@/lib/tenant-theme';

type TenantProfile = {
  id: number;
  name: string;
  slug: string;
  logo_url: string | null;
  support_email: string | null;
  support_phone: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  accent_color: string | null;
};

function initialsFromName(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function TenantMark({ displayName, logoUrl }: { displayName: string; logoUrl: string | null }) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = logoUrl?.trim() || null;
  useEffect(() => {
    setImgFailed(false);
  }, [src]);
  const showImg = Boolean(src && !src.startsWith('data:') && !imgFailed);

  if (showImg) {
    return (
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-zinc-200 bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- tenant URLs are dynamic / external */}
        <img src={src!} alt="" className="h-8 w-8 object-contain p-0.5" onError={() => setImgFailed(true)} />
      </span>
    );
  }
  return (
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--primary)] text-xs font-semibold tracking-tight text-white"
      aria-hidden
    >
      {initialsFromName(displayName)}
    </span>
  );
}

export function TenantConsoleShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const profileQ = useQuery({
    queryKey: ['tenant-console-profile', activeTenantId],
    enabled: Boolean(accessToken && activeTenantId),
    queryFn: () =>
      apiFetch<TenantProfile>('/tenant/profile', {
        accessToken: accessToken!,
        tenantId: activeTenantId!,
      }),
  });

  const profile = profileQ.data;
  const displayName =
    profile?.name ??
    (activeTenantId
      ? `Tenant #${activeTenantId}`
      : user?.isSuperAdmin
        ? 'Platform admin'
        : 'Tenant workspace');
  const themeStyle = tenantThemeVars(themeFromTenant(profile ?? null));
  const onEvents = pathname === '/console/t';
  const onEventDetail = pathname.startsWith('/console/t/events/');

  const signOut = () => {
    logout();
    router.push('/auth/login');
  };

  return (
    <div
      className={cn('tenant-themed flex min-h-dvh flex-col bg-white text-zinc-900')}
      style={themeStyle}
    >
      <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
            <Link
              href="/console/t"
              className="flex min-w-0 items-center gap-3 rounded-md outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-zinc-400"
            >
              <TenantMark displayName={displayName} logoUrl={profile?.logo_url ?? null} />
              <div className="min-w-0 text-left">
                <p className="truncate text-base font-semibold tracking-tight text-zinc-900">{displayName}</p>
                <p className="truncate text-xs text-zinc-500">
                  {user?.isSuperAdmin && !activeTenantId ? 'Super admin' : 'Manager console'}
                </p>
              </div>
            </Link>

            <nav className="hidden items-center gap-6 border-l border-zinc-200 pl-5 sm:flex" aria-label="Console">
              <Link
                href="/console/t"
                className={cn(
                  'text-sm font-medium transition-colors',
                  onEvents && !onEventDetail
                    ? 'text-[var(--primary)]'
                    : 'text-zinc-600 hover:text-zinc-900'
                )}
              >
                Events
              </Link>
              {profile?.slug ? (
                <Link
                  href={`/t/${profile.slug}`}
                  className="text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Public site ↗
                </Link>
              ) : null}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            {user?.isSuperAdmin && !activeTenantId ? (
              <p className="text-xs text-amber-800">
                Set active tenant context to load branding.
                <Link className="ml-2 font-semibold underline underline-offset-2" href="/console/super">
                  Super admin
                </Link>
              </p>
            ) : null}
            {user ? (
              <>
                <span className="hidden max-w-[200px] truncate text-xs text-zinc-500 sm:inline" title={user.email}>
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/auth/login"
                className="rounded-md bg-[var(--primary)] px-3 py-2 text-xs font-medium text-white hover:bg-[var(--primary-hover)]"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        <div className="border-t border-zinc-100 bg-white px-4 py-2 sm:hidden">
          <nav className="flex flex-wrap gap-4" aria-label="Console mobile">
            <Link
              href="/console/t"
              className={cn(
                'text-xs font-medium',
                onEvents && !onEventDetail ? 'text-[var(--primary)]' : 'text-zinc-600'
              )}
            >
              Events
            </Link>
            {profile?.slug ? (
              <Link
                href={`/t/${profile.slug}`}
                className="text-xs font-medium text-zinc-600"
                target="_blank"
                rel="noopener noreferrer"
              >
                Public site ↗
              </Link>
            ) : null}
          </nav>
        </div>
      </header>

      <main className="relative flex-1 bg-white">{children}</main>

      <footer className="mt-auto border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="text-sm text-zinc-600">
            <p className="font-medium text-zinc-800">{displayName}</p>
            <p className="mt-1 text-xs text-zinc-500">
              © {new Date().getFullYear()} · Virtual Event Platform
            </p>
          </div>
          <div className="flex flex-col gap-2 text-sm sm:items-end">
            {profile?.support_email ? (
              <a
                className="font-medium text-[var(--primary)] underline-offset-4 hover:underline"
                href={`mailto:${profile.support_email}`}
              >
                {profile.support_email}
              </a>
            ) : (
              <span className="text-xs text-zinc-400">Support email not set</span>
            )}
            {profile?.support_phone ? (
              <a className="text-xs text-zinc-500 hover:text-zinc-800" href={`tel:${profile.support_phone.replace(/\s/g, '')}`}>
                {profile.support_phone}
              </a>
            ) : null}
          </div>
        </div>
      </footer>
    </div>
  );
}
