const { Server } = require('socket.io');
const auth = require('../auth');
const canvasState = require('../services/canvasState');
const sessions = require('../db/sessionRepository');
const pluginManager = require('../plugins/manager');
const { v4: uuid } = require('uuid');

function setupSockets(httpServer, corsOrigin) {
  const io = new Server(httpServer, { cors: { origin: corsOrigin, methods: ['GET', 'POST'] } });

  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    const payload = auth.verify(token);
    if (!payload) return next(new Error('Invalid token'));
    socket.userId = payload.sub;
    socket.displayName = payload.name;
    next();
  });

  io.on('connection', (socket) => {
    socket.on('join-session', ({ sessionId }, ack) => {
      const s = sessions.find(sessionId);
      if (!s) { socket.emit('error', { message: 'Session not found' }); if (ack) ack({ error: 'not found' }); return; }
      if (!s.is_public && !sessions.isMember(sessionId, socket.userId)) { socket.emit('error', { message: 'Forbidden' }); return; }
      socket.join(sessionId);
      canvasState.addMember(sessionId, socket.userId);
      socket.sessionId = sessionId;
      const state = canvasState.ensureState(sessionId);
      socket.emit('session-state', { elements: state.elements, metadata: state.metadata, version: state.version });
      socket.to(sessionId).emit('user-joined', { userId: socket.userId, displayName: socket.displayName });
      if (ack) ack({ ok: true });
    });

    socket.on('leave-session', ({ sessionId }) => {
      socket.leave(sessionId);
      canvasState.removeMember(sessionId, socket.userId);
      socket.to(sessionId).emit('user-left', { userId: socket.userId });
      socket.to(sessionId).emit('cursor-removed', { userId: socket.userId });
    });

    socket.on('draw', (data) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      const element = { id: data.id || uuid(), ...data, createdBy: socket.userId, createdAt: new Date().toISOString() };
      canvasState.addElement(sessionId, element);
      pluginManager.runHook(sessionId, 'onDraw', element);
      socket.to(sessionId).emit('element-added', element);
    });

    socket.on('sticky-add', (data) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      const element = { ...data, id: data.id || uuid(), type: 'sticky', createdBy: socket.userId, createdAt: new Date().toISOString() };
      canvasState.addElement(sessionId, element);
      pluginManager.runHook(sessionId, 'onStickyAdd', element);
      socket.to(sessionId).emit('element-added', element);
    });

    socket.on('sticky-edit', ({ id, text }) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      const el = canvasState.updateElement(sessionId, id, { text });
      socket.to(sessionId).emit('element-updated', { id, changes: { text } });
    });

    socket.on('erase', ({ id }) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      const ok = canvasState.removeElement(sessionId, id);
      if (ok) socket.to(sessionId).emit('element-removed', { id });
    });

    socket.on('update-element', ({ id, changes }) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      const el = canvasState.updateElement(sessionId, id, changes);
      if (el) socket.to(sessionId).emit('element-updated', { id, changes });
    });

    socket.on('cursor-move', ({ x, y }) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      canvasState.setCursor(sessionId, socket.userId, { x, y, displayName: socket.displayName });
      socket.to(sessionId).emit('cursor-update', { userId: socket.userId, displayName: socket.displayName, x, y });
    });

    socket.on('undo', ({ elementId }) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      const ok = canvasState.removeElement(sessionId, elementId);
      if (ok) socket.to(sessionId).emit('element-removed', { id: elementId });
    });

    socket.on('redo', (element) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      canvasState.addElement(sessionId, element);
      socket.to(sessionId).emit('element-added', element);
    });

    socket.on('request-sync', ({}, ack) => {
      const sessionId = socket.sessionId;
      if (!sessionId) return;
      const state = canvasState.getState(sessionId);
      socket.emit('session-state', { elements: state.elements, metadata: state.metadata, version: state.version });
      if (ack) ack({ ok: true });
    });

    socket.on('webrtc-signal', ({ to, signal }) => {
      io.to(to).emit('webrtc-signal', { from: socket.id, signal });
    });

    socket.on('webrtc-join', ({ sessionId }) => {
      socket.join(`video-${sessionId}`);
      socket.to(`video-${sessionId}`).emit('webrtc-peer', { peerId: socket.id });
    });

    socket.on('webrtc-leave', ({ sessionId }) => {
      socket.leave(`video-${sessionId}`);
      socket.to(`video-${sessionId}`).emit('webrtc-peer-left', { peerId: socket.id });
    });

    socket.on('disconnect', () => {
      if (socket.sessionId) {
        canvasState.removeMember(socket.sessionId, socket.userId);
        socket.to(socket.sessionId).emit('user-left', { userId: socket.userId });
        socket.to(socket.sessionId).emit('cursor-removed', { userId: socket.userId });
        socket.to(`video-${socket.sessionId}`).emit('webrtc-peer-left', { peerId: socket.id });
      }
    });
  });

  return io;
}

module.exports = { setupSockets };