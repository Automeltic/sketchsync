let createCanvas;
try {
  createCanvas = require('canvas').createCanvas;
} catch {
  createCanvas = null;
}

function render(elements, metadata) {
  if (!createCanvas) throw new Error('canvas native module not available (install libcairo2-dev etc.)');
  const w = (metadata && metadata.canvasWidth) || 1920;
  const h = (metadata && metadata.canvasHeight) || 1080;
  const bg = (metadata && metadata.backgroundColor) || '#ffffff';
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (const el of elements) {
    ctx.globalAlpha = el.opacity != null ? el.opacity : 1;
    ctx.strokeStyle = el.strokeColor || '#000000';
    ctx.lineWidth = el.strokeWidth || 2;
    ctx.fillStyle = el.color || '#ffeb3b';
    if (el.type === 'freehand' && Array.isArray(el.points) && el.points.length > 1) {
      ctx.beginPath();
      ctx.moveTo(el.points[0].x, el.points[0].y);
      for (let i = 1; i < el.points.length; i++) ctx.lineTo(el.points[i].x, el.points[i].y);
      ctx.stroke();
    } else if (el.type === 'rectangle') {
      ctx.strokeRect(el.x, el.y, el.width, el.height);
    } else if (el.type === 'circle') {
      const r = Math.max(1, Math.min(el.width, el.height) / 2);
      ctx.beginPath();
      ctx.arc(el.x + el.width / 2, el.y + el.height / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (el.type === 'line') {
      ctx.beginPath();
      ctx.moveTo(el.x1, el.y1);
      ctx.lineTo(el.x2, el.y2);
      ctx.stroke();
    } else if (el.type === 'sticky') {
      ctx.fillRect(el.x, el.y, el.width, el.height);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.strokeRect(el.x, el.y, el.width, el.height);
      ctx.fillStyle = '#000000';
      ctx.font = `${el.fontSize || 14}px sans-serif`;
      wrapText(ctx, el.text || '', el.x + 10, el.y + 24, el.width - 20, (el.fontSize || 14) + 4);
    }
    ctx.globalAlpha = 1;
  }
  return canvas;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(/\s+/);
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function exportPng(elements, metadata) {
  return render(elements, metadata).toBuffer('image/png');
}

module.exports = { render, exportPng };
