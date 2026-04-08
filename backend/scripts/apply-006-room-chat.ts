/**
 * Applies database/006_room_live_chat.sql using DB_* from backend/.env
 * Run from backend folder: npm run migrate:room-chat
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlPath = join(__dirname, '..', '..', 'database', '006_room_live_chat.sql');

async function main() {
  const sql = readFileSync(sqlPath, 'utf8');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'virtual_event',
    multipleStatements: true,
  });
  try {
    await conn.query(sql);
    console.log('OK: room_live_messages table is ready (006_room_live_chat.sql).');
  } finally {
    await conn.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
