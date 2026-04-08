import mysql from 'mysql2/promise';
import type { Env } from '../../config/env.js';

export function createPool(env: Env) {
  if (env.DATABASE_URL) {
    return mysql.createPool(env.DATABASE_URL);
  }
  return mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 20,
    namedPlaceholders: true,
    dateStrings: true,
  });
}

export type DbPool = ReturnType<typeof createPool>;
