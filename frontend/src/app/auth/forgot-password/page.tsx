'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-12">
      <Card className="p-8">
        <h1 className="font-serif text-2xl font-semibold text-zinc-950">Forgot password</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Enter your email. If an account exists, reset instructions will be sent when the feature is enabled.
        </p>
        {done ? (
          <p className="mt-6 text-sm text-zinc-700">If an account exists for this email, you will receive reset instructions.</p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            {error ? <p className="text-sm text-red-700">{error}</p> : null}
            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
            <Button type="submit">Submit</Button>
          </form>
        )}
        <p className="mt-6 text-sm">
          <Link className="text-[var(--accent)] underline-offset-4 hover:underline" href="/auth/login">
            Back to sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
