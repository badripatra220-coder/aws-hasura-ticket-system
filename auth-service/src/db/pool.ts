import sql from 'mssql';
import { env } from '../config/env.js';

let poolPromise: Promise<sql.ConnectionPool> | undefined;

export function getPool(): Promise<sql.ConnectionPool> {
  if (!poolPromise) {
    const pool = new sql.ConnectionPool({
      server: env.DB_HOST,
      port: env.DB_PORT,
      database: env.DB_NAME,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      options: {
        encrypt: env.DB_ENCRYPT,
        trustServerCertificate: env.DB_TRUST_SERVER_CERTIFICATE,
        enableArithAbort: true,
      },
      pool: {
        min: 1,
        max: 10,
        idleTimeoutMillis: 30_000,
      },
      requestTimeout: 15_000,
      connectionTimeout: 15_000,
    });
    poolPromise = pool.connect();
    pool.on('error', (error) => {
      console.error('MSSQL pool error', error);
    });
  }
  return poolPromise;
}

export async function checkDatabase(): Promise<void> {
  const pool = await getPool();
  await pool.request().query('SELECT 1 AS ok');
}

export async function closePool(): Promise<void> {
  if (!poolPromise) return;
  const pool = await poolPromise;
  await pool.close();
  poolPromise = undefined;
}
