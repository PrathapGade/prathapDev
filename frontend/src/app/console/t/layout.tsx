import type { Metadata } from 'next';
import { TenantConsoleShell } from '@/components/console/tenant-console-shell';

export const metadata: Metadata = {
  title: 'Manager console',
  description: 'Tenant operations, events, and analytics',
};

export default function TenantConsoleLayout({ children }: { children: React.ReactNode }) {
  return <TenantConsoleShell>{children}</TenantConsoleShell>;
}
