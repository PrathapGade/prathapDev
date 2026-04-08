import type { Metadata } from 'next';
import { IBM_Plex_Sans, IBM_Plex_Serif, Outfit } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/app-providers';

const sans = IBM_Plex_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600'],
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
});

const serif = IBM_Plex_Serif({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['500', '600'],
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
});

/** Headlines / VR HUD — geometric, event-tech */
const display = Outfit({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'sans-serif'],
});

export const metadata: Metadata = {
  title: 'Virtual Event Platform',
  description:
    'Multi-tenant virtual and hybrid events: registration, zones, booths, live sessions, lead capture, and manager console.',
  icons: { icon: '/globe.svg' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${sans.variable} ${serif.variable} ${display.variable} min-h-dvh bg-[var(--background)] font-sans antialiased`}
        suppressHydrationWarning
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
