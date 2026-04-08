import 'dotenv/config';
import { createServer } from 'node:http';
import { loadEnv } from './config/env.js';
import { createPool } from './shared/database/pool.js';
import { createApp } from './app.js';
import { attachCounsellorLiveWss } from './modules/counsellor-live/counsellor-live-ws.js';

const env = loadEnv();
const pool = createPool(env);
const app = createApp(env, pool);
const server = createServer(app);
attachCounsellorLiveWss(server, pool);

server.listen(env.PORT, () => {
  console.log(`API listening on port ${env.PORT}`);
});
