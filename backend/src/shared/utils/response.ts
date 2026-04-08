import type { Response } from 'express';

/** MySQL BIGINT / DECIMAL can surface as BigInt; plain JSON.stringify throws. */
function jsonSafe(value: unknown): unknown {
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const o = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(o)) {
      out[k] = jsonSafe(o[k]);
    }
    return out;
  }
  return value;
}

export function ok<T>(res: Response, data: T, status = 200) {
  res.status(status).json({ success: true, data: jsonSafe(data) as T });
}

export function created<T>(res: Response, data: T) {
  res.status(201).json({ success: true, data: jsonSafe(data) as T });
}
