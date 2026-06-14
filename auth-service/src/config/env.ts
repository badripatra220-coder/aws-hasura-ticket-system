import 'dotenv/config';
import { z } from 'zod';

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(1433),
  DB_NAME: z.string().min(1).default('SupportDesk'),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(12),
  DB_ENCRYPT: booleanString.default(false),
  DB_TRUST_SERVER_CERTIFICATE: booleanString.default(true),
  JWT_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().min(1).default('support-desk-auth'),
  JWT_AUDIENCE: z.string().min(1).default('support-desk-api'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(300).max(3600).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  REFRESH_TOKEN_PEPPER: z.string().min(32),
  COOKIE_SECURE: booleanString.default(false),
  PUBLIC_ORIGIN: z.string().url(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
