const router = require('express').Router();
const auth = require('../auth');
const sessions = require('../db/sessionRepository');
const snapshots = require('../db/snapshotRepository');
const plugins = require('../db/pluginRepository');
const canvasState = require('../services/canvasState');
const exporter = require('../export');
const pdfExporter = require('../export/pdf');
const htmlExporter = require('../export/html');
const templates = require('../templates');
const pluginRepo = require('../db/pluginRepository');

router.use(auth.authRequired);

router.get('/', (req, res) => {
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  res.json(sessions.listForUser(req.user.id, page, limit));
});

router.post('/', (req, res) => {
  const { name, isPublic, template } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Name required' });
  let initialElements = [];
  let initialMeta = null;
  if (template) {
    const tpl = templates.get(template);
    if (tpl) { initialElements = tpl.elements.map((e) => ({ ...e, createdBy: req.user.id, createdAt: new Date().toISOString() })); initialMeta = tpl.metadata; }
  }
  const session = sessions.create(name, req.user.id, !!isPublic, template || null);
  if (initialElements.length || initialMeta) canvasState.setState(session.id, initialElements, initialMeta);
  canvasState.saveNow(session.id);
  res.status(201).json(session);
});

router.get('/:id', (req, res) => {
  const s = sessions.find(req.params.id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  if (!sessions.isMember(req.params.id, req.user.id) && !s.is_public) return res.status(403).json({ error: 'Forbidden' });
  res.json(s);
});

router.patch('/:id', (req, res) => {
  if (sessions.ownerOf(req.params.id) !== req.user.id) return res.status(403).json({ error: 'Owner only' });
  const { name, isPublic } = req.body || {};
  res.json(sessions.update(req.params.id, name, isPublic));
});

router.delete('/:id', (req, res) => {
  const ok = sessions.remove(req.params.id, req.user.id);
  if (!ok) return res.status(403).json({ error: 'Owner only or not found' });
  res.json({ success: true });
});

router.post('/:id/join', (req, res) => {
  const s = sessions.find(req.params.id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  if (!s.is_public && !sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  res.json(sessions.join(req.params.id, req.user.id, 'editor'));
});

router.post('/:id/export', (req, res) => {
  if (!sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const fmt = (req.query.format || req.body?.format || 'png').toLowerCase();
  const state = canvasState.getState(req.params.id) || canvasState.ensureState(req.params.id);
  const elements = state.elements;
  const metadata = state.metadata;
  if (fmt === 'png') {
    if (!exporter.exportPng) return res.status(501).json({ error: 'PNG export not available (native canvas module missing)' });
    const buf = exporter.exportPng(elements, metadata);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.id}.png"`);
    return res.send(buf);
  }
  if (fmt === 'pdf') {
    pdfExporter.exportPdf(elements, metadata).then((buf) => {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${req.params.id}.pdf"`);
      res.send(buf);
    }).catch((e) => res.status(500).json({ error: 'PDF export failed', details: e.message }));
    return;
  }
  if (fmt === 'html') {
    const html = htmlExporter.exportHtml(elements, metadata);
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.id}.html"`);
    return res.send(html);
  }
  res.status(400).json({ error: 'Unsupported format' });
});

router.get('/:id/snapshots', (req, res) => {
  if (!sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  res.json(snapshots.listForSession(req.params.id));
});

router.post('/:id/snapshots', (req, res) => {
  if (!sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const snap = canvasState.saveNow(req.params.id);
  if (!snap) return res.json({ message: 'No changes to save', snapshot: null });
  res.status(201).json({ snapshot: snap });
});

router.get('/:id/snapshots/:snapId', (req, res) => {
  if (!sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const snap = snapshots.getSnapshot(req.params.snapId);
  if (!snap || snap.session_id !== req.params.id) return res.status(404).json({ error: 'Not found' });
  res.json(snap);
});

router.post('/:id/restore', (req, res) => {
  if (!sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const { snapshotId } = req.body || {};
  const snap = canvasState.loadFromSnapshot(req.params.id, snapshotId);
  if (!snap) return res.status(404).json({ error: 'Snapshot not found' });
  res.json({ success: true, snapshot: snap });
});

router.post('/:id/plugins', (req, res) => {
  if (!sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const { pluginId, config } = req.body || {};
  if (!pluginId) return res.status(400).json({ error: 'pluginId required' });
  res.status(201).json(pluginRepo.install(req.params.id, pluginId, config || {}));
});

router.delete('/:id/plugins/:instanceId', (req, res) => {
  if (!sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const ok = pluginRepo.uninstall(req.params.instanceId);
  if (!ok) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
});

router.get('/:id/plugins', (req, res) => {
  if (!sessions.isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  res.json(pluginRepo.listInstances(req.params.id));
});

module.exports = router;