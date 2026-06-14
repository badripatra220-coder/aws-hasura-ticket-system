import sql from 'mssql';
import { getPool } from '../db/pool.js';

export interface RefreshTokenRecord {
  tokenId: string;
  userId: number;
  expiresAt: Date;
  revokedAt: Date | null;
}

interface RefreshTokenRow {
  token_id: string;
  user_id: number;
  expires_at: Date;
  revoked_at: Date | null;
}

export async function saveRefreshToken(input: {
  tokenId: string;
  userId: number;
  tokenHash: string;
  expiresAt: Date;
  userAgent: string | null;
  ipAddress: string | null;
}): Promise<void> {
  const pool = await getPool();
  await pool.request()
    .input('tokenId', sql.UniqueIdentifier, input.tokenId)
    .input('userId', sql.Int, input.userId)
    .input('tokenHash', sql.Char(64), input.tokenHash)
    .input('expiresAt', sql.DateTime2, input.expiresAt)
    .input('userAgent', sql.NVarChar(512), input.userAgent)
    .input('ipAddress', sql.VarChar(64), input.ipAddress)
    .query(`
      INSERT INTO dbo.refresh_tokens
        (token_id, user_id, token_hash, expires_at, user_agent, ip_address)
      VALUES
        (@tokenId, @userId, @tokenHash, @expiresAt, @userAgent, @ipAddress)
    `);
}

export async function findRefreshToken(tokenHash: string): Promise<RefreshTokenRecord | null> {
  const pool = await getPool();
  const result = await pool.request()
    .input('tokenHash', sql.Char(64), tokenHash)
    .query<RefreshTokenRow>(`
      SELECT TOP (1) token_id, user_id, expires_at, revoked_at
      FROM dbo.refresh_tokens
      WHERE token_hash = @tokenHash
    `);
  const row = result.recordset[0];
  return row ? {
    tokenId: row.token_id,
    userId: row.user_id,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
  } : null;
}

export async function revokeRefreshToken(tokenId: string, replacementTokenId?: string): Promise<boolean> {
  const pool = await getPool();
  const result = await pool.request()
    .input('tokenId', sql.UniqueIdentifier, tokenId)
    .input('replacementTokenId', sql.UniqueIdentifier, replacementTokenId ?? null)
    .query(`
      UPDATE dbo.refresh_tokens
      SET revoked_at = COALESCE(revoked_at, SYSUTCDATETIME()),
          replaced_by_token_id = @replacementTokenId
      WHERE token_id = @tokenId AND revoked_at IS NULL
    `);
  return (result.rowsAffected[0] ?? 0) === 1;
}

export async function revokeAllUserRefreshTokens(userId: number): Promise<void> {
  const pool = await getPool();
  await pool.request()
    .input('userId', sql.Int, userId)
    .query(`
      UPDATE dbo.refresh_tokens
      SET revoked_at = COALESCE(revoked_at, SYSUTCDATETIME())
      WHERE user_id = @userId AND revoked_at IS NULL
    `);
}
