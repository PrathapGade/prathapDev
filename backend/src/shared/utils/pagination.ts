import { z } from 'zod';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
  q: z.string().optional(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function offsetLimit(p: PaginationQuery) {
  const limit = p.pageSize;
  const offset = (p.page - 1) * limit;
  return { limit, offset };
}

export function listMeta(total: number, p: PaginationQuery) {
  return {
    page: p.page,
    pageSize: p.pageSize,
    total,
    totalPages: Math.ceil(total / p.pageSize) || 1,
  };
}
