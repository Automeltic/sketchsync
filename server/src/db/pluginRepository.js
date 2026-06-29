const { getDb } = require('../db');
const { v4: uuid } = require('uuid');

function list() {
  return getDb().prepare('SELECT id, name, description, version, entry_point, config_schema, built_in FROM plugins').all()
    .map((p) => ({ ...p, built_in: !!p.built_in, configSchema: safeJson(p.config_schema) }));
}

function find(id) {
  return getDb().prepare('SELECT * FROM plugins WHERE id = ?').get(id);
}

function install(sessionId, pluginId, configObj = {}) {
  const db = getDb();
  const id = uuid();
  db.prepare(`INSERT INTO plugin_instances (id,session_id,plugin_id,config) VALUES (?,?,?,?)`)
    .run(id, sessionId, pluginId, JSON.stringify(configObj));
  return findInstance(id);
}

function findInstance(id) {
  const row = getDb().prepare(`
    SELECT pi.*, p.name, p.entry_point
    FROM plugin_instances pi JOIN plugins p ON p.id = pi.plugin_id
    WHERE pi.id = ?
  `).get(id);
  if (!row) return null;
  return { ...row, enabled: !!row.enabled, config: safeJson(row.config) };
}

function listInstances(sessionId) {
  return getDb().prepare(`
    SELECT pi.id, pi.plugin_id, pi.config, pi.enabled, p.name, p.entry_point
    FROM plugin_instances pi JOIN plugins p ON p.id = pi.plugin_id
    WHERE pi.session_id = ?
  `).all(sessionId).map((r) => ({ ...r, enabled: !!r.enabled, config: safeJson(r.config) }));
}

function uninstall(instanceId) {
  const db = getDb();
  const r = db.prepare('DELETE FROM plugin_instances WHERE id = ?').run(instanceId);
  return r.changes > 0;
}

function safeJson(s) { try { return s ? JSON.parse(s) : null; } catch { return null; } }

module.exports = { list, find, install, findInstance, listInstances, uninstall };