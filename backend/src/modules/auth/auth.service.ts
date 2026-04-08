import type { Env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { signAccess } from '../../shared/utils/jwt.js';
import { verifyPassword } from '../../shared/utils/password.js';
import { hashToken, randomRefreshToken } from '../../shared/utils/tokenHash.js';
import { AuthRepository } from './auth.repository.js';

function parseDurationToMs(expr: string): number {
  const m = /^(\d+)([smhd])$/i.exec(expr.trim());
  if (!m) throw new Error(`Invalid duration: ${expr}`);
  const n = Number(m[1]);
  const u = m[2].toLowerCase();
  const mult = u === 's' ? 1000 : u === 'm' ? 60_000 : u === 'h' ? 3_600_000 : 86_400_000;
  return n * mult;
}

export class AuthService {
  constructor(
    private readonly env: Env,
    private readonly repo: AuthRepository
  ) {}

  async login(email: string, password: string) {
    const user = await this.repo.findActiveByEmail(email);
    if (!user || user.status !== 'ACTIVE') {
      throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
    }
    const match = await verifyPassword(password, user.password_hash);
    if (!match) {
      throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
    }
    const jwtUser = await this.repo.loadJwtUser(user.id);
    if (!jwtUser) {
      throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
    }
    const accessToken = signAccess(jwtUser, this.env.JWT_ACCESS_SECRET, this.env.JWT_ACCESS_EXPIRES);
    const rawRefresh = randomRefreshToken();
    const refreshHash = hashToken(rawRefresh);
    const expMs = parseDurationToMs(this.env.JWT_REFRESH_EXPIRES);
    const expiresAt = new Date(Date.now() + expMs);
    await this.repo.insertRefreshToken(user.id, jwtUser.tenantId, refreshHash, expiresAt);
    await this.repo.updateLastLogin(user.id);
    return { accessToken, refreshToken: rawRefresh, expiresAt, user: jwtUser };
  }

  async refresh(rawRefresh: string | undefined) {
    if (!rawRefresh) {
      throw new AppError(401, 'Refresh token missing', 'UNAUTHORIZED');
    }
    const row = await this.repo.findValidRefreshToken(hashToken(rawRefresh));
    if (!row) {
      throw new AppError(401, 'Invalid refresh token', 'UNAUTHORIZED');
    }
    const jwtUser = await this.repo.loadJwtUser(row.user_id);
    if (!jwtUser) {
      throw new AppError(401, 'Invalid refresh token', 'UNAUTHORIZED');
    }
    const accessToken = signAccess(jwtUser, this.env.JWT_ACCESS_SECRET, this.env.JWT_ACCESS_EXPIRES);
    return { accessToken, user: jwtUser };
  }

  async logout(userId: number, rawRefresh?: string) {
    if (rawRefresh) {
      const row = await this.repo.findValidRefreshToken(hashToken(rawRefresh));
      if (row && row.user_id === userId) {
        await this.repo.revokeRefreshToken(row.id);
      }
    } else {
      await this.repo.revokeAllUserRefreshTokens(userId);
    }
  }

  async me(userId: number) {
    const jwtUser = await this.repo.loadJwtUser(userId);
    if (!jwtUser) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    return jwtUser;
  }
}
