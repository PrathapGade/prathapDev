'use client';

import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';

const schema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  message: z.string().min(4),
  intake: z.string().optional(),
  amount: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function BoothLeadForm({ eventId, boothId }: { eventId: number; boothId: number }) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await apiFetch(`/events/${eventId}/leads/submit`, {
        method: 'POST',
        body: JSON.stringify({
          formSlug: 'booth-interest',
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          boothId,
          payload: {
            intake: values.intake,
            amount: values.amount,
            message: values.message,
          },
          sourcePage: typeof window !== 'undefined' ? window.location.pathname : undefined,
        }),
      });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submit failed');
    }
  };

  if (done) {
    return (
      <Card variant="spatial" className="p-6">
        <p className="text-sm font-medium text-zinc-900">Thank you</p>
        <p className="mt-2 text-sm text-zinc-600">A representative will follow up shortly.</p>
      </Card>
    );
  }

  return (
    <Card variant="spatial" className="p-6">
      <h2 className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-cyan-900/75">Request a follow-up</h2>
      <p className="mt-2 text-sm text-zinc-600">Share a short note — we’ll route this to the booth team.</p>
      <form className="mt-4 space-y-3" onSubmit={handleSubmit(onSubmit)}>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <input className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" placeholder="Full name" {...register('fullName')} />
        <input className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" placeholder="Email" type="email" {...register('email')} />
        <input className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" placeholder="Phone (optional)" {...register('phone')} />
        <input className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" placeholder="Preferred intake (optional)" {...register('intake')} />
        <input className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" placeholder="Approx loan amount (optional)" {...register('amount')} />
        <textarea className="min-h-[100px] w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" placeholder="How can we help?" {...register('message')} />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending…' : 'Submit'}
        </Button>
      </form>
    </Card>
  );
}
