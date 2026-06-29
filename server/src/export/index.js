let png;
try { png = require('./png'); } catch { png = null; }
const { exportPdf } = require('./pdf');
const { exportHtml } = require('./html');

module.exports = {
  exportPng: png ? png.exportPng : null,
  render: png ? png.render : null,
  exportPdf,
  exportHtml,
};
