const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../../../.env') });
dotenv.config(); // also load server/.env if present

function bool(v, def) {
  if (v === undefined) return def;
  return v === '1' || v === 'true' || v === 'yes';
}

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  host: process.env.HOST || '0.0.0.0',
  databasePath: process.env.DATABASE_PATH || path.join(__dirname, '../../data/sketchsync.db'),
  snapshotDir: process.env.SNAPSHOT_DIR || path.join(__dirname, '../../data/snapshots'),
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  redisUrl: process.env.REDIS_URL || '',
  autosaveIntervalMs: parseInt(process.env.AUTOSAVE_INTERVAL_MS || '30000', 10),
  pluginSandbox: bool(process.env.PLUGIN_SANDBOX_ENABLED, true),
  pluginDir: process.env.PLUGIN_DIR || path.join(__dirname, '../plugins'),
  peerjs: {
    host: process.env.PEERJS_HOST || 'localhost',
    port: parseInt(process.env.PEERJS_PORT || '9000', 10),
    path: process.env.PEERJS_PATH || '/peerjs',
    secure: bool(process.env.PEERJS_SECURE, false),
  },
  turn: {
    url: process.env.TURN_URL || '',
    username: process.env.TURN_USERNAME || '',
    credential: process.env.TURN_CREDENTIAL || '',
  },
};