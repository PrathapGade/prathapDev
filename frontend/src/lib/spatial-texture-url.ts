/** Root-relative paths fail TextureLoader in some R3F setups; absolute same-origin URLs are reliable. */
export function resolveSpatialAssetUrl(url: string | null | undefined): string | null {
  const s = url?.trim();
  if (!s) return null;
  if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:') || s.startsWith('blob:')) return s;
  if (typeof window === 'undefined') return s;
  if (s.startsWith('/')) return `${window.location.origin}${s}`;
  return s;
}
