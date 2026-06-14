import { createHash, randomBytes } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { env } from '../config/env.js';
import type { AuthenticatedUser, PublicUser } from '../types/domain.js';

const jwtKey = new TextEncoder().encode(env.JWT_SECRET);

export async function createAccessToken(user: PublicUser): Promise<string> {
  const role = user.role;
  return new SignJWT({
    email: user.email,
    name: user.fullName,
    'https://hasura.io/jwt/claims': {
      'x-hasura-allowed-roles': [role],
      'x-hasura-default-role': role,
      'x-hasura-user-id': String(user.userId),
    },
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(String(user.userId))
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${env.ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(jwtKey);
}

export async function verifyAccessToken(token: string): Promise<AuthenticatedUser> {
  const { payload } = await jwtVerify(token, jwtKey, {
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    algorithms: ['HS256'],
  });

  const claims = payload['https://hasura.io/jwt/claims'];
  if (!payload.sub || !payload.email || typeof claims !== 'object' || claims === null) {
    throw new Error('Invalid access token claims');
  }

  const role = (claims as Record<string, unknown>)['x-hasura-default-role'];
  if (role !== 'employee' && role !== 'support_engineer' && role !== 'administrator') {
    throw new Error('Invalid role claim');
  }

  return {
    userId: Number(payload.sub),
    email: String(payload.email),
    role,
  };
}

export function createRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(`${token}:${env.REFRESH_TOKEN_PEPPER}`).digest('hex');
}
