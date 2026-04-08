'use client';

import { cn } from '@/lib/cn';
import { ExpoverseSpatialProvider } from '@/components/spatial/expoverse-spatial-context';

export function SpatialRouteChrome({
  children,
  fontClassName,
}: {
  children: React.ReactNode;
  fontClassName: string;
}) {
  return (
    <ExpoverseSpatialProvider>
      <div
        className={cn(
          'expoverse-spatial min-h-dvh font-ev-sans text-[var(--ev-text)] antialiased',
          fontClassName
        )}
      >
        {children}
      </div>
    </ExpoverseSpatialProvider>
  );
}
