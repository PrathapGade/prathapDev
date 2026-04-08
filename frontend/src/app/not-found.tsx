import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <div>
        <p className="text-sm font-medium text-zinc-500">404</p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-zinc-900">Page not found</h1>
        <p className="mt-2 text-sm text-zinc-600">That URL does not exist or was removed.</p>
      </div>
      <Link href="/" className="rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90">
        Back to home
      </Link>
    </div>
  );
}
