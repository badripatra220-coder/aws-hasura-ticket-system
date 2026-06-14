import sql from 'mssql';
import { getPool } from '../db/pool.js';

export async function writeAuthAudit(input: {
  userId: number | null;
  eventType: string;
  success: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  details?: string;
}): Promise<void> {
  try {
    const pool = await getPool();
    await pool.request()
      .input('userId', sql.Int, input.userId)
      .input('eventType', sql.VarChar(50), input.eventType)
      .input('success', sql.Bit, input.success)
      .input('ipAddress', sql.VarChar(64), input.ipAddress)
      .input('userAgent', sql.NVarChar(512), input.userAgent)
      .input('details', sql.NVarChar(1000), input.details ?? null)
      .query(`
        INSERT INTO dbo.auth_audit_log
          (user_id, event_type, success, ip_address, user_agent, details)
        VALUES
          (@userId, @eventType, @success, @ipAddress, @userAgent, @details)
      `);
  } catch (error) {
    console.error('Unable to write auth audit log', error);
  }
}
