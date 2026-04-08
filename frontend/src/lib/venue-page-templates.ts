export type VenueTemplateKind = 'booth' | 'room' | 'webinar';

export type VenueTemplateDef = { id: string; label: string; description: string };

export const BOOTH_PAGE_TEMPLATES: VenueTemplateDef[] = [
  { id: 'classic', label: 'Classic', description: 'Breadcrumb, header, live card, then story and reps.' },
  { id: 'hero', label: 'Hero banner', description: 'Gradient hero with title; content flows underneath.' },
  { id: 'split', label: 'Split focus', description: 'Live join beside long copy on large screens.' },
  { id: 'compact', label: 'Compact', description: 'Tighter vertical rhythm for dense programmes.' },
];

export const ROOM_PAGE_TEMPLATES: VenueTemplateDef[] = [
  { id: 'classic', label: 'Classic', description: 'Standard counselling room layout.' },
  { id: 'hero', label: 'Hero banner', description: 'Welcoming gradient header before join.' },
  { id: 'split', label: 'Split focus', description: 'Join card beside briefing text.' },
  { id: 'compact', label: 'Compact', description: 'Reduced spacing for quick sessions.' },
  { id: 'warm', label: 'Warm welcome', description: 'Soft warm hero tones for 1:1 rooms.' },
];

export const WEBINAR_PAGE_TEMPLATES: VenueTemplateDef[] = [
  { id: 'classic', label: 'Classic', description: 'Balanced live chrome around video.' },
  { id: 'stage', label: 'Broadcast stage', description: 'Subtle stage frame and cyan emphasis.' },
  { id: 'minimal', label: 'Minimal', description: 'Maximum space for video; low chrome.' },
  { id: 'sidebar', label: 'Sidebar', description: 'Left accent rail suggesting agenda context.' },
];

export function templatesForKind(kind: VenueTemplateKind): VenueTemplateDef[] {
  if (kind === 'booth') return BOOTH_PAGE_TEMPLATES;
  if (kind === 'room') return ROOM_PAGE_TEMPLATES;
  return WEBINAR_PAGE_TEMPLATES;
}

export function parseEntityConfig(raw: unknown): Record<string, unknown> {
  if (raw == null) return {};
  if (typeof raw === 'string') {
    try {
      const p = JSON.parse(raw) as unknown;
      return p && typeof p === 'object' && !Array.isArray(p) ? { ...(p as object) } : {};
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) return { ...(raw as object) } as Record<string, unknown>;
  return {};
}

export function getPageTemplateId(kind: VenueTemplateKind, raw: unknown): string {
  const o = parseEntityConfig(raw);
  const id = typeof o.pageTemplate === 'string' ? o.pageTemplate : 'classic';
  const valid = templatesForKind(kind).some((t) => t.id === id);
  return valid ? id : 'classic';
}

export function mergePageTemplateConfig(existing: unknown, pageTemplate: string): Record<string, unknown> {
  return { ...parseEntityConfig(existing), pageTemplate };
}
