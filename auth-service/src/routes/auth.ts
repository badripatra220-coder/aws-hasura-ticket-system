import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import { env } from '../config/env.js';
import { verifyAccessToken, hashRefreshToken } from '../lib/tokens.js';
import { loginSchema } from '../schemas/auth.js';
import { authenticateCredentials, rotateRefreshToken, type TokenPair } from '../services/authService.js';
import { writeAuthAudit } from '../services/auditRepository.js';
import { revokeRefreshToken, findRefreshToken } from '../services/refreshTokenRepository.js';
import { findPublicUserById } from '../services/userRepository.js';

const refreshCookieName = 'support_refresh';

function clientContext(request: FastifyRequest): { userAgent: string | null; ipAddress: string | null } {
  const rawUserAgent = request.headers['user-agent'];
  return {
    userAgent: typeof rawUserAgent === 'string' ? rawUserAgent.slice(0, 512) : null,
    ipAddress: request.ip?.slice(0, 64) ?? null,
  };
}

function validateOrigin(request: FastifyRequest, reply: FastifyReply): boolean {
  const origin = request.headers.origin;
  if (origin && origin !== env.PUBLIC_ORIGIN) {
    void reply.code(403).send({ error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Request origin is not allowed.' } });
    return false;
  }
  return true;
}

function setRefreshCookie(reply: FastifyReply, pair: TokenPair): void {
  reply.setCookie(refreshCookieName, pair.refreshToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'strict',
    path: '/api/auth',
    expires: pair.refreshExpiresAt,
  });
}

function clearRefreshCookie(reply: FastifyReply): void {
  reply.clearCookie(refreshCookieName, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'strict',
    path: '/api/auth',
  });
}

async function requireAccessToken(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    await reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: 'A valid access token is required.' } });
    return;
  }

  try {
    request.authenticatedUser = await verifyAccessToken(authorization.slice(7));
  } catch {
    await reply.code(401).send({ error: { code: 'UNAUTHORIZED', message: 'The access token is invalid or expired.' } });
  }
}

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onSend', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    reply.header('Pragma', 'no-cache');
  });

  app.post('/api/auth/login', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    if (!validateOrigin(request, reply)) return;

    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Enter a valid email and a password of at least 12 characters.',
          fields: parsed.error.flatten().fieldErrors,
        },
      });
    }

    const context = clientContext(request);
    const pair = await authenticateCredentials(parsed.data.email, parsed.data.password, context);
    if (!pair) {
      await writeAuthAudit({
        userId: null,
        eventType: 'LOGIN',
        success: false,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        details: 'Invalid credentials or inactive account',
      });
      return reply.code(401).send({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } });
    }

    setRefreshCookie(reply, pair);
    await writeAuthAudit({
      userId: pair.user.userId,
      eventType: 'LOGIN',
      success: true,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });
    return reply.send({ accessToken: pair.accessToken, expiresIn: pair.expiresIn, user: pair.user });
  });

  app.post('/api/auth/refresh', {
    config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    if (!validateOrigin(request, reply)) return;
    const rawToken = request.cookies[refreshCookieName];
    if (!rawToken) {
      clearRefreshCookie(reply);
      return reply.code(401).send({ error: { code: 'REFRESH_REQUIRED', message: 'The session has expired.' } });
    }

    const pair = await rotateRefreshToken(rawToken, clientContext(request));
    if (!pair) {
      clearRefreshCookie(reply);
      return reply.code(401).send({ error: { code: 'INVALID_REFRESH_TOKEN', message: 'The session is invalid or expired.' } });
    }

    setRefreshCookie(reply, pair);
    return reply.send({ accessToken: pair.accessToken, expiresIn: pair.expiresIn, user: pair.user });
  });

  app.post('/api/auth/logout', async (request, reply) => {
    if (!validateOrigin(request, reply)) return;
    const rawToken = request.cookies[refreshCookieName];
    if (rawToken) {
      const record = await findRefreshToken(hashRefreshToken(rawToken));
      if (record) await revokeRefreshToken(record.tokenId);
    }
    clearRefreshCookie(reply);
    return reply.code(204).send();
  });

  app.get('/api/auth/me', { preHandler: requireAccessToken }, async (request, reply) => {
    if (!request.authenticatedUser) return;
    const user = await findPublicUserById(request.authenticatedUser.userId);
    if (!user) {
      return reply.code(401).send({ error: { code: 'USER_NOT_FOUND', message: 'The authenticated account is unavailable.' } });
    }
    return reply.send({ user });
  });
};
