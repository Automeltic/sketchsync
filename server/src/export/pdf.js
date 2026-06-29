const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const png = require('./png');

async function exportPdf(elements, metadata) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const w = (metadata && metadata.canvasWidth) || 1920;
  const h = (metadata && metadata.canvasHeight) || 1080;
  const page = doc.addPage([w, h]);
  const bg = (metadata && metadata.backgroundColor) || '#ffffff';
  page.drawRectangle({ x: 0, y: 0, width: w, height: h, color: hexToRgb(bg) });

  for (const el of elements) {
    const opacity = el.opacity != null ? el.opacity : 1;
    const stroke = hexToRgb(el.strokeColor || '#000000');
    if (el.type === 'freehand' && Array.isArray(el.points) && el.points.length > 1) {
      for (let i = 1; i < el.points.length; i++) {
        page.drawLine({
          start: { x: el.points[i - 1].x, y: flip(el.points[i - 1].y, h) },
          end: { x: el.points[i].x, y: flip(el.points[i].y, h) },
          thickness: el.strokeWidth || 2,
          color: stroke,
          opacity,
        });
      }
    } else if (el.type === 'rectangle') {
      page.drawRectangle({ x: el.x, y: flip(el.y + el.height, h), width: el.width, height: el.height, borderColor: stroke, borderWidth: (el.strokeWidth || 2) / 2, opacity });
    } else if (el.type === 'circle') {
      page.drawEllipse({ x: el.x + el.width / 2, y: flip(el.y + el.height / 2, h), xScale: Math.max(1, el.width / 2), yScale: Math.max(1, el.height / 2), borderColor: stroke, borderWidth: (el.strokeWidth || 2) / 2, opacity });
    } else if (el.type === 'line') {
      page.drawLine({ start: { x: el.x1, y: flip(el.y1, h) }, end: { x: el.x2, y: flip(el.y2, h) }, thickness: el.strokeWidth || 2, color: stroke, opacity });
    } else if (el.type === 'sticky') {
      page.drawRectangle({ x: el.x, y: flip(el.y + el.height, h), width: el.width, height: el.height, color: hexToRgb(el.color || '#ffeb3b'), opacity });
      page.drawRectangle({ x: el.x, y: flip(el.y + el.height, h), width: el.width, height: el.height, borderColor: rgb(0, 0, 0), borderWidth: 0.5 });
      const size = el.fontSize || 14;
      page.drawText(String(el.text || ''), { x: el.x + 10, y: flip(el.y + 24, h), size, font, color: rgb(0, 0, 0), maxWidth: el.width - 20 });
    }
  }
  return await doc.save();
}

function flip(y, h) { return h - y; }
function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return rgb(0, 0, 0);
  return rgb(parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255);
}

module.exports = { exportPdf };