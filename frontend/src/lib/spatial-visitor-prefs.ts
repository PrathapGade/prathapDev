export type VisitorSilhouette = 'neutral' | 'feminine' | 'masculine';

const WELCOME = 'vep-spatial-welcome-seen';
const AVATAR = 'vep-spatial-avatar-style';

export function spatialWelcomeKey(tenantSlug: string, eventSlug: string) {
  return `${WELCOME}:${tenantSlug}:${eventSlug}`;
}

export function spatialAvatarKey(tenantSlug: string, eventSlug: string) {
  return `${AVATAR}:${tenantSlug}:${eventSlug}`;
}

export function readVisitorSilhouette(tenantSlug: string, eventSlug: string): VisitorSilhouette {
  if (typeof window === 'undefined') return 'neutral';
  const raw = window.localStorage.getItem(spatialAvatarKey(tenantSlug, eventSlug));
  if (raw === 'feminine' || raw === 'masculine' || raw === 'neutral') return raw;
  return 'neutral';
}

export function hasSeenSpatialWelcome(tenantSlug: string, eventSlug: string): boolean {
  if (typeof window === 'undefined') return true;
  return window.localStorage.getItem(spatialWelcomeKey(tenantSlug, eventSlug)) === '1';
}

export function markSpatialWelcomeComplete(
  tenantSlug: string,
  eventSlug: string,
  silhouette: VisitorSilhouette
) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(spatialWelcomeKey(tenantSlug, eventSlug), '1');
  window.localStorage.setItem(spatialAvatarKey(tenantSlug, eventSlug), silhouette);
}
