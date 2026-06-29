const { getDb } = require('../db');
const { v4: uuid } = require('uuid');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');

function ensureDir() {
  if (!fs.existsSync(config.snapshotDir)) fs.mkdirSync(config.snapshotDir, { recursive: true });
}

function snapshotPath(sessionId, version) {
  return path.join(config.snapshotDir, `${sessionId}_v${version}.json`);
}

function create(sessionId, elements, metadata) {
  ensureDir();
  const db = getDb();
  const last = db.prepare('SELECT MAX(version) as v FROM canvas_states WHERE session_id = ?').get(sessionId);
  const version = (last && last.v ? last.v : 0) + 1;
  const id = uuid();
  const spath = snapshotPath(sessionId, version);
  const content = {
    version: 1,
    timestamp: new Date().toISOString(),
    elements,
    metadata: metadata || { canvasWidth: 1920, canvasHeight: 1080, backgroundColor: '#ffffff' },
  };
  fs.writeFileSync(spath, JSON.stringify(content, null, 2));
  db.prepare(`INSERT INTO canvas_states (id,session_id,snapshot_path,version) VALUES (?,?,?,?)`)
    .run(id, sessionId, spath, version);
  return { id, version, snapshotPath: spath, createdAt: new Date().toISOString() };
}

function listForSession(sessionId) {
  const db = getDb();
  const rows = db.prepare('SELECT id, version, created_at FROM canvas_states WHERE session_id = ? ORDER BY version DESC').all(sessionId);
  return rows.map((r) => ({ id: r.id, version: r.version, createdAt: r.created_at }));
}

function getSnapshot(id) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM canvas_states WHERE id = ?').get(id);
  if (!row) return null;
  try {
    const content = JSON.parse(fs.readFileSync(row.snapshot_path, 'utf8'));
    return { ...row, content };
  } catch {
    return null;
  }
}

function getLatest(sessionId) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM canvas_states WHERE session_id = ? ORDER BY version DESC LIMIT 1').get(sessionId);
  if (!row) return null;
  try {
    const content = JSON.parse(fs.readFileSync(row.snapshot_path, 'utf8'));
    return { ...row, content };
  } catch {
    return null;
  }
}

function restore(sessionId, snapshotId) {
  const snap = getSnapshot(snapshotId);
  if (!snap || snap.session_id !== sessionId) return null;
  return create(sessionId, snap.content.elements, snap.content.metadata);
}

module.exports = { create, listForSession, getSnapshot, getLatest, restore };