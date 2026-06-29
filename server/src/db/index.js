const Database = require('better-sqlite3');
const config = require('../config');
const fs = require('node:fs');
const path = require('node:path');

let dbInstance = null;

function initDb(dbPath = config.databasePath) {
  if (dbInstance) return dbInstance;
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  dbInstance = new Database(dbPath);
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');
  migrate(dbInstance);
  return dbInstance;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      avatar_url TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_id TEXT NOT NULL REFERENCES users(id),
      is_public INTEGER DEFAULT 0,
      template TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS session_members (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id),
      role TEXT CHECK(role IN ('owner','editor','viewer')) DEFAULT 'editor',
      joined_at TEXT DEFAULT (datetime('now')),
      UNIQUE(session_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS canvas_states (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      snapshot_path TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS plugins (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      version TEXT,
      entry_point TEXT,
      config_schema TEXT,
      built_in INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS plugin_instances (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      plugin_id TEXT NOT NULL REFERENCES plugins(id),
      config TEXT,
      enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  seedBuiltInPlugins(db);
}

function seedBuiltInPlugins(db) {
  const existing = db.prepare('SELECT COUNT(*) as c FROM plugins').get().c;
  if (existing > 0) return;
  const stmt = db.prepare(`INSERT INTO plugins (id,name,description,version,entry_point,config_schema,built_in) VALUES (?,?,?,?,?,?,1)`);
  stmt.run('plugin-sticky-organizer', 'Sticky Organizer', 'Auto-group sticky notes by color', '1.0.0', 'builtin:sticky-organizer', JSON.stringify({ type: 'object', properties: {} }));
  stmt.run('plugin-vote-counter', 'Vote Counter', 'Count vote stamps on sticky notes', '1.0.0', 'builtin:vote-counter', JSON.stringify({ type: 'object', properties: {} }));
}

function getDb() {
  if (!dbInstance) initDb();
  return dbInstance;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = { initDb, getDb, closeDb, migrate };