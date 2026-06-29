const templates = {
  blank: { name: 'Blank', metadata: { canvasWidth: 1920, canvasHeight: 1080, backgroundColor: '#ffffff' }, elements: [] },
  brainstorm: {
    name: 'Brainstorm',
    metadata: { canvasWidth: 1920, canvasHeight: 1080, backgroundColor: '#fafafa' },
    elements: [
      { id: 't1', type: 'sticky', x: 200, y: 150, width: 220, height: 160, color: '#ffeb3b', text: 'Ideas', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
      { id: 't2', type: 'sticky', x: 200, y: 350, width: 220, height: 160, color: '#a5d6a7', text: 'Keep', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
      { id: 't3', type: 'sticky', x: 200, y: 550, width: 220, height: 160, color: '#ef9a9a', text: 'Drop', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
    ],
  },
  retro: {
    name: 'Retrospective',
    metadata: { canvasWidth: 1920, canvasHeight: 1080, backgroundColor: '#ffffff' },
    elements: [
      { id: 'r1', type: 'sticky', x: 100, y: 120, width: 200, height: 120, color: '#90caf9', text: 'Went well', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
      { id: 'r2', type: 'sticky', x: 350, y: 120, width: 200, height: 120, color: '#ffcc80', text: 'Could improve', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
      { id: 'r3', type: 'sticky', x: 600, y: 120, width: 200, height: 120, color: '#a5d6a7', text: 'Action items', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
    ],
  },
  kanban: {
    name: 'Kanban',
    metadata: { canvasWidth: 1920, canvasHeight: 1080, backgroundColor: '#ffffff' },
    elements: [
      { id: 'k1', type: 'sticky', x: 80, y: 80, width: 200, height: 60, color: '#eeeeee', text: 'To Do', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
      { id: 'k2', type: 'sticky', x: 320, y: 80, width: 200, height: 60, color: '#eeeeee', text: 'In Progress', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
      { id: 'k3', type: 'sticky', x: 560, y: 80, width: 200, height: 60, color: '#eeeeee', text: 'Done', fontSize: 16, createdBy: 'template', createdAt: new Date().toISOString() },
    ],
  },
  wireframe: {
    name: 'Wireframe',
    metadata: { canvasWidth: 1920, canvasHeight: 1080, backgroundColor: '#ffffff' },
    elements: [
      { id: 'w1', type: 'rectangle', x: 100, y: 100, width: 400, height: 300, strokeColor: '#000000', strokeWidth: 2, createdBy: 'template', createdAt: new Date().toISOString() },
      { id: 'w2', type: 'rectangle', x: 600, y: 100, width: 200, height: 300, strokeColor: '#000000', strokeWidth: 2, createdBy: 'template', createdAt: new Date().toISOString() },
    ],
  },
};

function list() { return Object.entries(templates).map(([k, v]) => ({ id: k, name: v.name })); }
function get(id) { return templates[id] ? templates[id] : null; }

module.exports = { list, get, all: templates };