import type { CSSProperties } from 'react';

/** Public tenant branding fields from the API (all optional / nullable). */
export type TenantTheme = {
  primary_color?: string | null;
  accent_color?: string | null;
  secondary_color?: string | null;
};

export function tenantThemeVars(theme: TenantTheme | null | undefined): CSSProperties | undefined {
  if (!theme) return undefined;
  const style: Record<string, string> = {};
  if (theme.primary_color) style['--primary'] = theme.primary_color;
  if (theme.accent_color) style['--accent'] = theme.accent_color;
  if (theme.secondary_color) style['--gold'] = theme.secondary_color;
  return Object.keys(style).length ? (style as CSSProperties) : undefined;
}

/** Picks branding fields from any tenant payload for PublicShell. */
export function themeFromTenant(
  t: { primary_color?: string | null; accent_color?: string | null; secondary_color?: string | null } | null | undefined
): TenantTheme | undefined {
  if (!t) return undefined;
  if (!t.primary_color && !t.accent_color && !t.secondary_color) return undefined;
  return {
    primary_color: t.primary_color,
    accent_color: t.accent_color,
    secondary_color: t.secondary_color,
  };
}
