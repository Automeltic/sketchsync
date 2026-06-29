const snapshots = require('../db/snapshotRepository');
const config = require('../config');

const boards = new Map();

function getState(sessionId) {
  return boards.get(sessionId) || null;
}

function ensureState(sessionId) {
  let state = boards.get(sessionId);
  if (state) return state;
  const latest = snapshots.getLatest(sessionId);
  state = {
    sessionId,
    version: latest ? latest.version : 0,
    elements: latest ? latest.content.elements : [],
    metadata: latest ? latest.content.metadata : { canvasWidth: 1920, canvasHeight: 1080, backgroundColor: '#ffffff' },
    lastSavedAt: latest ? latest.createdAt : null,
    dirty: false,
    saveTimer: null,
    cursors: new Map(),
    members: new Set(),
  };
  boards.set(sessionId, state);
  return state;
}

function addElement(sessionId, element) {
  const state = ensureState(sessionId);
  state.elements.push(element);
  state.dirty = true;
  scheduleSave(sessionId);
  return element;
}

function removeElement(sessionId, elementId) {
  const state = ensureState(sessionId);
  const before = state.elements.length;
  state.elements = state.elements.filter((e) => e.id !== elementId);
  state.dirty = state.dirty || state.elements.length !== before;
  if (state.dirty) scheduleSave(sessionId);
  return state.elements.length !== before;
}

function updateElement(sessionId, elementId, changes) {
  const state = ensureState(sessionId);
  const el = state.elements.find((e) => e.id === elementId);
  if (!el) return null;
  Object.assign(el, changes);
  state.dirty = true;
  scheduleSave(sessionId);
  return el;
}

function setCursor(sessionId, userId, cursor) {
  const state = ensureState(sessionId);
  state.cursors.set(userId, cursor);
}

function removeCursor(sessionId, userId) {
  const state = ensureState(sessionId);
  if (state) state.cursors.delete(userId);
}

function getCursorsForSession(sessionId) {
  const state = ensureState(sessionId);
  return Array.from(state.cursors.entries()).map(([userId, c]) => ({ userId, ...c }));
}

function setState(sessionId, elements, metadata) {
  const state = ensureState(sessionId);
  state.elements = elements;
  if (metadata) state.metadata = metadata;
  state.dirty = true;
  scheduleSave(sessionId);
}

function addMember(sessionId, userId) { ensureState(sessionId).members.add(userId); }
function removeMember(sessionId, userId) { const s = boards.get(sessionId); if (s) { s.members.delete(userId); s.cursors.delete(userId); } }
function getMembers(sessionId) { const s = boards.get(sessionId); return s ? Array.from(s.members) : []; }

function scheduleSave(sessionId) {
  const state = boards.get(sessionId);
  if (!state || !state.dirty) return;
  if (state.saveTimer) return;
  state.saveTimer = setTimeout(() => { saveNow(sessionId); }, config.autosaveIntervalMs);
}

function saveNow(sessionId) {
  const state = boards.get(sessionId);
  if (!state || !state.dirty) return null;
  if (state.saveTimer) { clearTimeout(state.saveTimer); state.saveTimer = null; }
  const snap = snapshots.create(sessionId, state.elements, state.metadata);
  state.version = snap.version;
  state.lastSavedAt = snap.createdAt;
  state.dirty = false;
  return snap;
}

function loadFromSnapshot(sessionId, snapshotId) {
  const snap = snapshots.restore(sessionId, snapshotId);
  if (!snap) return null;
  const state = ensureState(sessionId);
  const content = snapshots.getSnapshot(snap.id).content;
  state.elements = content.elements;
  state.metadata = content.metadata;
  state.version = snap.version;
  state.dirty = false;
  return snap;
}

function flushAll() {
  for (const id of boards.keys()) saveNow(id);
}

module.exports = {
  ensureState, getState, addElement, removeElement, updateElement,
  setCursor, removeCursor,
  setState, addMember, removeMember, getMembers, getCursorsForSession,
  saveNow, loadFromSnapshot, flushAll,
};