import { DM_Sans, Syne } from 'next/font/google';
import '@/styles/expoverse-spatial.css';
import { SpatialRouteChrome } from './spatial-route-chrome';

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-ev-display',
  weight: ['400', '600', '700', '800'],
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-ev-sans',
  weight: ['300', '400', '500'],
  style: ['normal', 'italic'],
});

export default function SpatialEventLayout({ children }: { children: React.ReactNode }) {
  return <SpatialRouteChrome fontClassName={`${syne.variable} ${dmSans.variable}`}>{children}</SpatialRouteChrome>;
}
