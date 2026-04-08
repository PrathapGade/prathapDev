import { format, isValid, parseISO } from 'date-fns';
import type { SpatialSession } from './types';

export function sessionSubtitle(s: SpatialSession): string | null {
  const a = parseISO(s.start_datetime);
  const b = s.end_datetime ? parseISO(s.end_datetime) : null;
  const time =
    isValid(a) && b && isValid(b)
      ? `${format(a, 'EEE d MMM · HH:mm')} – ${format(b, 'HH:mm')}`
      : isValid(a)
        ? format(a, 'EEE d MMM yyyy · HH:mm')
        : '';
  const sp = s.speaker_label?.trim();
  return [time, sp].filter(Boolean).join(' · ') || null;
}
