'use client';

import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';

const schema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  studyDestination: z.string().optional(),
  courseInterest: z.string().optional(),
  fundingRequired: z.boolean().optional(),
  consentAccepted: z.boolean().refine((v) => v, { message: 'Consent is required' }),
});

type FormValues = z.infer<typeof schema>;

export function RegisterForm(props: { eventId: number; tenantSlug: string; eventSlug: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { consentAccepted: false, fundingRequired: false },
  });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await apiFetch(`/events/${props.eventId}/register`, {
        method: 'POST',
        body: JSON.stringify({
          registrationType: 'STUDENT',
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          studyDestination: values.studyDestination,
          courseInterest: values.courseInterest,
          fundingRequired: values.fundingRequired,
          consentAccepted: true,
          source: 'web',
        }),
      });
      router.push(`/t/${props.tenantSlug}/e/${props.eventSlug}/lobby?registered=1`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <div>
        <label className="text-sm font-medium text-zinc-800">Full name</label>
        <input className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" {...register('fullName')} />
        {errors.fullName ? <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p> : null}
      </div>
      <div>
        <label className="text-sm font-medium text-zinc-800">Email</label>
        <input className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" type="email" {...register('email')} />
        {errors.email ? <p className="mt-1 text-xs text-red-600">{errors.email.message}</p> : null}
      </div>
      <div>
        <label className="text-sm font-medium text-zinc-800">Phone</label>
        <input className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" {...register('phone')} />
      </div>
      <div>
        <label className="text-sm font-medium text-zinc-800">Study destination</label>
        <input className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" {...register('studyDestination')} />
      </div>
      <div>
        <label className="text-sm font-medium text-zinc-800">Course interest</label>
        <input className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm" {...register('courseInterest')} />
      </div>
      <label className="flex items-start gap-2 text-sm text-zinc-700">
        <Controller
          name="fundingRequired"
          control={control}
          render={({ field }) => (
            <input type="checkbox" className="mt-1" checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />
          )}
        />
        I am exploring funding options
      </label>
      <label className="flex items-start gap-2 text-sm text-zinc-700">
        <Controller
          name="consentAccepted"
          control={control}
          render={({ field }) => (
            <input type="checkbox" className="mt-1" checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />
          )}
        />
        I agree to be contacted about this event and related services.
      </label>
      {errors.consentAccepted ? <p className="text-xs text-red-600">{errors.consentAccepted.message}</p> : null}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting…' : 'Complete registration'}
      </Button>
    </form>
  );
}
