import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { verifyPassword } from '../lib/password.js';
import { createAccessToken, createRefreshToken, hashRefreshToken } from '../lib/tokens.js';
import { findPublicUserById, findUserByEmail, recordFailedLogin, recordSuccessfulLogin } from './userRepository.js';
import { findRefreshToken, revokeAllUserRefreshTokens, revokeRefreshToken, saveRefreshToken } from './refreshTokenRepository.js';
import type { PublicUser } from '../types/domain.js';

export interface TokenPair {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: PublicUser;
}

function refreshExpiry(): Date {
  return new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}

async function issueTokenPair(
  user: PublicUser,
  context: { userAgent: string | null; ipAddress: string | null },
  prepared?: { tokenId: string; refreshToken: string; refreshExpiresAt: Date },
): Promise<TokenPair> {
  const refreshToken = prepared?.refreshToken ?? createRefreshToken();
  const refreshExpiresAt = prepared?.refreshExpiresAt ?? refreshExpiry();
  await saveRefreshToken({
    tokenId: prepared?.tokenId ?? randomUUID(),
    userId: user.userId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshExpiresAt,
    userAgent: context.userAgent,
    ipAddress: context.ipAddress,
  });

  return {
    accessToken: await createAccessToken(user),
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
    refreshToken,
    refreshExpiresAt,
    user,
  };
}

export async function authenticateCredentials(
  email: string,
  password: string,
  context: { userAgent: string | null; ipAddress: string | null },
): Promise<TokenPair | null> {
  const user = await findUserByEmail(email);
  if (!user || !user.isActive || (user.lockedUntil && user.lockedUntil.getTime() > Date.now())) return null;
  if (!(await verifyPassword(password, user.passwordHash))) {
    await recordFailedLogin(user.userId);
    return null;
  }
  await recordSuccessfulLogin(user.userId);
  const publicUser = {
    userId: user.userId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    department: user.department,
  };
  return issueTokenPair(publicUser, context);
}

export async function rotateRefreshToken(
  rawToken: string,
  context: { userAgent: string | null; ipAddress: string | null },
): Promise<TokenPair | null> {
  const existing = await findRefreshToken(hashRefreshToken(rawToken));
  if (!existing) return null;
  if (existing.revokedAt) {
    await revokeAllUserRefreshTokens(existing.userId);
    return null;
  }
  if (existing.expiresAt.getTime() <= Date.now()) return null;

  const user = await findPublicUserById(existing.userId);
  if (!user) return null;

  const prepared = {
    tokenId: randomUUID(),
    refreshToken: createRefreshToken(),
    refreshExpiresAt: refreshExpiry(),
  };
  const wonRotation = await revokeRefreshToken(existing.tokenId, prepared.tokenId);
  if (!wonRotation) {
    await revokeAllUserRefreshTokens(existing.userId);
    return null;
  }
  return issueTokenPair(user, context, prepared);
}
