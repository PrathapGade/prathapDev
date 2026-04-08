'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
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
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#f4f4f5' }}>
        <div style={{ maxWidth: 400, textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#18181b' }}>Something went wrong</h1>
          <p style={{ marginTop: 8, fontSize: '0.875rem', color: '#52525b' }}>The app hit a critical error. Try reloading the page.</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 20,
              padding: '10px 18px',
              fontSize: '0.875rem',
              fontWeight: 600,
              color: '#fff',
              background: '#0d3839',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
          <p style={{ marginTop: 16, fontSize: '0.8125rem', color: '#71717a' }}>
            <Link href="/" style={{ color: '#0d3839', fontWeight: 600 }}>
              Go to home
            </Link>
          </p>
        </div>
      </body>
    </html>
  );
}
