import type { NextPageContext } from 'next';
import Link from 'next/link';

/**
 * Pages Router fallback error page. Next dev uses this when App Router cannot render an error
 * UI via `app/error.tsx` alone (see Next `base-server` `/_error` lookup). Prevents the blank
 * "missing required error components, refreshing..." dev response on uncaught 500s.
 */
export default function PagesRouterError({ statusCode }: { statusCode?: number }) {
  return (
    <div
      style={{
        fontFamily: 'system-ui, sans-serif',
        margin: 0,
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: '#fafafa',
        color: '#18181b',
      }}
    >
      <div style={{ maxWidth: 480, textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 600 }}>{statusCode ? `Error ${statusCode}` : 'Something went wrong'}</h1>
        <p style={{ marginTop: 12, fontSize: '0.875rem', color: '#52525b', lineHeight: 1.5 }}>
          The page could not be loaded. For event URLs, confirm the API is running and{' '}
          <code style={{ fontSize: '0.75rem', background: '#f4f4f5', padding: '2px 6px', borderRadius: 4 }}>
            NEXT_PUBLIC_API_URL
          </code>{' '}
          in{' '}
          <code style={{ fontSize: '0.75rem', background: '#f4f4f5', padding: '2px 6px', borderRadius: 4 }}>
            frontend/.env.local
          </code>{' '}
          points at your backend (e.g. <code style={{ fontSize: '0.75rem' }}>http://localhost:4000/api/v1</code>).
        </p>
        <p style={{ marginTop: 24 }}>
          <Link href="/" style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0d3839' }}>
            Back to home
          </Link>
        </p>
      </div>
    </div>
  );
}

PagesRouterError.getInitialProps = ({ res, err }: NextPageContext) => {
  const statusCode = res?.statusCode ?? err?.statusCode ?? 500;
  return { statusCode };
};
