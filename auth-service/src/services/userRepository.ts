import sql from 'mssql';
import { getPool } from '../db/pool.js';
import type { DatabaseUser, PublicUser, UserRole } from '../types/domain.js';

interface UserRow {
  user_id: number;
  full_name: string;
  email: string;
  role: UserRole;
  department: string | null;
  password_hash: string;
  is_active: boolean;
  locked_until: Date | null;
}

function mapPublicUser(row: UserRow): PublicUser {
  return {
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    department: row.department,
  };
}

export async function findUserByEmail(email: string): Promise<DatabaseUser | null> {
  const pool = await getPool();
  const result = await pool.request()
    .input('email', sql.NVarChar(180), email)
    .query<UserRow>(`
      SELECT TOP (1)
        user_id, full_name, email, role, department, password_hash, is_active, locked_until
      FROM dbo.users
      WHERE normalized_email = UPPER(@email)
    `);

  const row = result.recordset[0];
  if (!row) return null;
  return { ...mapPublicUser(row), passwordHash: row.password_hash, isActive: row.is_active, lockedUntil: row.locked_until };
}

export async function findPublicUserById(userId: number): Promise<PublicUser | null> {
  const pool = await getPool();
  const result = await pool.request()
    .input('userId', sql.Int, userId)
    .query<UserRow>(`
      SELECT TOP (1)
        user_id, full_name, email, role, department, password_hash, is_active, locked_until
      FROM dbo.users
      WHERE user_id = @userId AND is_active = 1
    `);
  const row = result.recordset[0];
  return row ? mapPublicUser(row) : null;
}

export async function recordFailedLogin(userId: number): Promise<void> {
  const pool = await getPool();
  await pool.request()
    .input('userId', sql.Int, userId)
    .query(`
      UPDATE dbo.users
      SET failed_login_count = failed_login_count + 1,
          locked_until = CASE WHEN failed_login_count + 1 >= 5 THEN DATEADD(MINUTE, 15, SYSUTCDATETIME()) ELSE locked_until END
      WHERE user_id = @userId
    `);
}

export async function recordSuccessfulLogin(userId: number): Promise<void> {
  const pool = await getPool();
  await pool.request()
    .input('userId', sql.Int, userId)
    .query(`
      UPDATE dbo.users
      SET failed_login_count = 0, locked_until = NULL, last_login_at = SYSUTCDATETIME()
      WHERE user_id = @userId
    `);
}
