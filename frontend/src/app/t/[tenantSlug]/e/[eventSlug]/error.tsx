'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/** Catches runtime errors for event routes (RSC/render failures bubble here when possible). */
export default function EventSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-zinc-900">Could not load this event</h1>
        <p className="mt-2 text-sm text-zinc-600">
          The API may be unreachable, or the event URL may be invalid. Check that the backend is running and the demo
          dataset is seeded.
        </p>
        {process.env.NODE_ENV === 'development' && error.message ? (
          <pre className="mt-4 max-h-40 overflow-auto rounded-lg bg-zinc-100 p-3 text-left text-xs text-zinc-700">{error.message}</pre>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800"
        >
          Try again
        </button>
        <Link href="/" className="rounded-lg border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">
          Home
        </Link>
      </div>
    </div>
  );
}
