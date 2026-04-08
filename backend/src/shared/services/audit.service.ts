import type { DbPool } from '../database/pool.js';
import { hashToken } from '../utils/tokenHash.js';

export async function writeAudit(
  pool: DbPool,
  params: {
    tenantId?: number | null;
    userId?: number | null;
    moduleName: string;
    actionName: string;
    entityType?: string | null;
    entityId?: number | null;
    oldValues?: unknown;
    newValues?: unknown;
    ip?: string | null;
    userAgent?: string | null;
  }
) {
  const ipHash = params.ip ? hashToken(params.ip) : null;
  await pool.execute(
    `INSERT INTO audit_logs (tenant_id, user_id, module_name, action_name, entity_type, entity_id, old_values_json, new_values_json, ip_hash, user_agent)
     VALUES (:tenantId, :userId, :moduleName, :actionName, :entityType, :entityId, :oldJson, :newJson, :ipHash, :ua)`,
    {
      tenantId: params.tenantId ?? null,
      userId: params.userId ?? null,
      moduleName: params.moduleName,
      actionName: params.actionName,
      entityType: params.entityType ?? null,
      entityId: params.entityId ?? null,
      oldJson: params.oldValues ? JSON.stringify(params.oldValues) : null,
      newJson: params.newValues ? JSON.stringify(params.newValues) : null,
      ipHash,
      ua: params.userAgent?.slice(0, 512) ?? null,
    }
  );
}
