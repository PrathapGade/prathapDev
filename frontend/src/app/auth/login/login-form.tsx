'use client';

import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type FormValues = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      const data = await apiFetch<{ accessToken: string; user: Record<string, unknown> }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      const u = data.user as {
        id: number | string;
        email: string;
        tenantId: number | string | null;
        roles: string[];
        isSuperAdmin: boolean;
      };
      const toNum = (v: number | string) => (typeof v === 'number' ? v : Number(v));
      const toTenantId = (v: number | string | null): number | null => {
        if (v == null) return null;
        const n = toNum(v);
        return Number.isFinite(n) ? n : null;
      };
      setAuth(data.accessToken, {
        id: toNum(u.id),
        email: u.email,
        tenantId: toTenantId(u.tenantId),
        roles: u.roles,
        isSuperAdmin: u.isSuperAdmin,
      });
      if (u.isSuperAdmin) router.push('/console/super');
      else router.push('/console/t');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    }
  };

  return (
    <Card className="p-8">
      <h1 className="font-serif text-2xl font-semibold text-zinc-950">Sign in</h1>
      <p className="mt-2 text-sm text-zinc-600">Tenant console and platform administration.</p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <div>
          <label className="text-sm font-medium text-zinc-800">Email</label>
          <input className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" type="email" autoComplete="email" {...register('email')} />
        </div>
        <div>
          <label className="text-sm font-medium text-zinc-800">Password</label>
          <input
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
            type="password"
            autoComplete="current-password"
            {...register('password')}
          />
        </div>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Continue'}
        </Button>
      </form>
      <p className="mt-6 text-sm text-zinc-600">
        <Link className="text-[var(--accent)] underline-offset-4 hover:underline" href="/auth/forgot-password">
          Forgot password
        </Link>
      </p>
    </Card>
  );
}
