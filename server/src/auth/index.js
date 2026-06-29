const jwt = require('jsonwebtoken');
const config = require('../config');
const users = require('../db/userRepository');

function sign(user) {
  return jwt.sign({ sub: user.id, email: user.email, name: user.display_name }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

function verify(token) {
  try { return jwt.verify(token, config.jwtSecret); } catch { return null; }
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  const payload = verify(token);
  if (!payload) return res.status(401).json({ error: 'Invalid token' });
  req.user = { id: payload.sub, email: payload.email, name: payload.name };
  next();
}

function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    const payload = verify(token);
    if (payload) req.user = { id: payload.sub, email: payload.email, name: payload.name };
  }
  next();
}

async function authenticateWithOAuth(provider, profile) {
  const email = (profile.emails && profile.emails[0] && profile.emails[0].value) || `${profile.id}@${provider}.local`;
  let user = users.findByEmail(email);
  if (!user) {
    const name = (profile.displayName || profile.username || email.split('@')[0]);
    user = users.create(email, uuidOAuthPassword(provider, profile.id), name, profile.photos && profile.photos[0] && profile.photos[0].value);
  }
  return user;
}

function uuidOAuthPassword() { return require('uuid').v4() + '-oauth-' + Date.now(); }

module.exports = { sign, verify, authRequired, optionalAuth, authenticateWithOAuth };