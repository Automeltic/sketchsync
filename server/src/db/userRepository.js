const { getDb } = require('../db');
const { v4: uuid } = require('uuid');
const bcrypt = require('bcryptjs');

function create(email, password, displayName, avatarUrl = null) {
  const db = getDb();
  const id = uuid();
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(`INSERT INTO users (id,email,password_hash,display_name,avatar_url) VALUES (?,?,?,?,?)`)
    .run(id, email.toLowerCase(), hash, displayName, avatarUrl);
  return findById(id);
}

function findByEmail(email) {
  return getDb().prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
}

function findById(id) {
  return getDb().prepare('SELECT id, email, display_name, avatar_url, created_at FROM users WHERE id = ?').get(id);
}

function verifyPassword(userRow, password) {
  if (!userRow || !userRow.password_hash) return false;
  return bcrypt.compareSync(password, userRow.password_hash);
}

module.exports = { create, findByEmail, findById, verifyPassword };