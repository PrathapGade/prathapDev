import type { RowDataPacket } from 'mysql2';
import type { DbPool } from '../../shared/database/pool.js';
import type { JwtUser } from '../../shared/types/auth.js';

type UserRow = RowDataPacket & {
  id: number;
  uuid: string;
  tenant_id: number | null;
  email: string;
  password_hash: string;
  status: string;
  first_name: string;
  last_name: string;
};

export class AuthRepository {
  constructor(private readonly pool: DbPool) {}

  async findActiveByEmail(email: string): Promise<UserRow | null> {
    const [rows] = await this.pool.execute<UserRow[]>(
      `SELECT id, uuid, tenant_id, email, password_hash, status, first_name, last_name
       FROM users WHERE email = :email AND deleted_at IS NULL LIMIT 1`,
      { email: email.toLowerCase().trim() }
    );
    return rows[0] ?? null;
  }

  async loadJwtUser(userId: number): Promise<JwtUser | null> {
    const [rows] = await this.pool.execute<UserRow[]>(
      `SELECT id, uuid, tenant_id, email, status, first_name, last_name FROM users WHERE id = :id AND deleted_at IS NULL`,
      { id: userId }
    );
    const u = rows[0];
    if (!u || u.status !== 'ACTIVE') return null;

    const [roleRows] = await this.pool.execute<(RowDataPacket & { code: string })[]>(
      `SELECT DISTINCT r.code
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
       WHERE u.id = :uid
         AND (
           (u.tenant_id IS NULL AND ur.tenant_id IS NULL)
           OR (u.tenant_id IS NOT NULL AND ur.tenant_id = u.tenant_id)
         )`,
      { uid: userId }
    );

    const [permRows] = await this.pool.execute<(RowDataPacket & { code: string })[]>(
      `SELECT DISTINCT p.code
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN role_permissions rp ON rp.role_id = ur.role_id
       JOIN permissions p ON p.id = rp.permission_id
       WHERE u.id = :uid
         AND (
           (u.tenant_id IS NULL AND ur.tenant_id IS NULL)
           OR (u.tenant_id IS NOT NULL AND ur.tenant_id = u.tenant_id)
         )`,
      { uid: userId }
    );

    const roles = roleRows.map((r) => r.code);
    const permissions = permRows.map((p) => p.code);
    const isSuperAdmin = roles.includes('SUPER_ADMIN');

    return {
      sub: u.id,
      uuid: u.uuid,
      email: u.email,
      tenantId: u.tenant_id,
      roles,
      permissions,
      isSuperAdmin,
    };
  }

  async updateLastLogin(userId: number) {
    await this.pool.execute(`UPDATE users SET last_login_at = NOW(3) WHERE id = :id`, { id: userId });
  }

  async insertRefreshToken(userId: number, tenantId: number | null, tokenHash: string, expiresAt: Date) {
    await this.pool.execute(
      `INSERT INTO refresh_tokens (user_id, tenant_id, token_hash, expires_at) VALUES (:uid, :tid, :th, :exp)`,
      { uid: userId, tid: tenantId, th: tokenHash, exp: expiresAt }
    );
  }

  async findValidRefreshToken(tokenHash: string) {
    const [rows] = await this.pool.execute<
      (RowDataPacket & { id: number; user_id: number; tenant_id: number | null })[]
    >(
      `SELECT id, user_id, tenant_id FROM refresh_tokens
       WHERE token_hash = :th AND revoked_at IS NULL AND expires_at > NOW(3) LIMIT 1`,
      { th: tokenHash }
    );
    return rows[0] ?? null;
  }

  async revokeRefreshToken(id: number) {
    await this.pool.execute(`UPDATE refresh_tokens SET revoked_at = NOW(3) WHERE id = :id`, { id });
  }

  async revokeAllUserRefreshTokens(userId: number) {
    await this.pool.execute(`UPDATE refresh_tokens SET revoked_at = NOW(3) WHERE user_id = :id AND revoked_at IS NULL`, {
      id: userId,
    });
  }
}
