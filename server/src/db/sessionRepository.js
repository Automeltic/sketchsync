const { getDb } = require('../db');
const { v4: uuid } = require('uuid');

function create(name, ownerId, isPublic = false, template = null) {
  const db = getDb();
  const id = uuid();
  db.prepare(`INSERT INTO sessions (id,name,owner_id,is_public,template) VALUES (?,?,?,?,?)`)
    .run(id, name, ownerId, isPublic ? 1 : 0, template);
  db.prepare(`INSERT INTO session_members (id,session_id,user_id,role) VALUES (?,?,?,?)`)
    .run(uuid(), id, ownerId, 'owner');
  return find(id);
}

function find(id) {
  const db = getDb();
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
  if (!session) return null;
  const members = db.prepare(`
    SELECT m.id, m.user_id, m.role, m.joined_at, u.display_name, u.avatar_url
    FROM session_members m JOIN users u ON u.id = m.user_id
    WHERE m.session_id = ?
  `).all(id);
  const plugins = db.prepare(`
    SELECT pi.id, pi.plugin_id, pi.config, pi.enabled, p.name
    FROM plugin_instances pi JOIN plugins p ON p.id = pi.plugin_id
    WHERE pi.session_id = ?
  `).all(id);
  return {
    ...session,
    is_public: !!session.is_public,
    members,
    plugins: plugins.map((p) => ({ ...p, enabled: !!p.enabled, config: safeJson(p.config) })),
  };
}

function listForUser(userId, page = 1, limit = 20) {
  const db = getDb();
  const offset = (page - 1) * limit;
  const sessions = db.prepare(`
    SELECT s.* FROM sessions s
    JOIN session_members m ON m.session_id = s.id
    WHERE m.user_id = ?
    ORDER BY s.updated_at DESC LIMIT ? OFFSET ?
  `).all(userId, limit, offset);
  const total = db.prepare(`
    SELECT COUNT(*) as c FROM session_members WHERE user_id = ?
  `).get(userId).c;
  return { sessions: sessions.map((s) => ({ ...s, is_public: !!s.is_public })), total };
}

function update(id, name, isPublic) {
  const db = getDb();
  if (name !== undefined) db.prepare('UPDATE sessions SET name = ?, updated_at = datetime("now") WHERE id = ?').run(name, id);
  if (isPublic !== undefined) db.prepare('UPDATE sessions SET is_public = ?, updated_at = datetime("now") WHERE id = ?').run(isPublic ? 1 : 0, id);
  return find(id);
}

function remove(id, userId) {
  const db = getDb();
  const s = db.prepare('SELECT owner_id FROM sessions WHERE id = ?').get(id);
  if (!s) return false;
  if (s.owner_id !== userId) return false;
  db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
  return true;
}

function join(id, userId, role = 'editor') {
  const db = getDb();
  db.prepare(`INSERT OR IGNORE INTO session_members (id,session_id,user_id,role) VALUES (?,?,?,?)`)
    .run(uuid(), id, userId, role);
  return find(id);
}

function isMember(id, userId) {
  const db = getDb();
  return !!db.prepare('SELECT 1 FROM session_members WHERE session_id = ? AND user_id = ?').get(id, userId);
}

function ownerOf(id) {
  const db = getDb();
  const s = db.prepare('SELECT owner_id FROM sessions WHERE id = ?').get(id);
  return s ? s.owner_id : null;
}

function touch(id) {
  getDb().prepare('UPDATE sessions SET updated_at = datetime("now") WHERE id = ?').run(id);
}

function safeJson(s) { try { return s ? JSON.parse(s) : null; } catch { return null; } }

module.exports = { create, find, listForUser, update, remove, join, isMember, ownerOf, touch };