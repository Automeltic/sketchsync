function exportHtml(elements, metadata) {
  const w = (metadata && metadata.canvasWidth) || 1920;
  const h = (metadata && metadata.canvasHeight) || 1080;
  const bg = (metadata && metadata.backgroundColor) || '#ffffff';
  const state = JSON.stringify({ elements, metadata: { canvasWidth: w, canvasHeight: h, backgroundColor: bg }, timestamp: new Date().toISOString() }, null, 2);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>SketchSync Export</title>
<style>
  body { margin:0; font-family: system-ui, sans-serif; background:#2a2a2a; color:#eee; }
  #wrap { display:flex; flex-direction:column; align-items:center; padding:16px; }
  canvas { background:${bg}; border:1px solid #444; box-shadow:0 4px 20px rgba(0,0,0,.4); max-width:100%; }
  #controls { margin:10px 0; display:flex; gap:8px; align-items:center; }
  button { background:#3a3a3a; color:#eee; border:1px solid #555; padding:6px 12px; border-radius:4px; cursor:pointer; }
  button:hover { background:#4a4a4a; }
  input[type=range]{ width:200px; }
  .label{ font-size:13px; color:#aaa; }
</style>
</head>
<body>
<div id="wrap">
  <h2>SketchSync Interactive Export</h2>
  <div id="controls">
    <button id="prev">◀ Prev</button>
    <span class="label">Step <span id="step">0</span> / <span id="total">0</span></span>
    <button id="next">Next ▶</button>
    <button id="play">▶ Play</button>
    <input id="speed" type="range" min="50" max="2000" value="300"/>
    <span class="label">Speed</span>
  </div>
  <canvas id="c" width="${w}" height="${h}"></canvas>
</div>
<script>
const STATE = ${state};
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const els = STATE.elements.slice().sort((a,b)=> (a.createdAt||'').localeCompare(b.createdAt||''));
let idx = 0;
function draw() {
  ctx.fillStyle = STATE.metadata.backgroundColor;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  for (let i=0;i<idx && i<els.length;i++){ drawEl(els[i]); }
  document.getElementById('step').textContent = Math.min(idx, els.length);
  document.getElementById('total').textContent = els.length;
}
function drawEl(el){
  ctx.globalAlpha = el.opacity != null ? el.opacity : 1;
  ctx.strokeStyle = el.strokeColor || '#000';
  ctx.lineWidth = el.strokeWidth || 2;
  ctx.fillStyle = el.color || '#ffeb3b';
  if (el.type === 'freehand' && el.points){ ctx.beginPath(); el.points.forEach((p,i)=> i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)); ctx.stroke(); }
  else if (el.type === 'rectangle') ctx.strokeRect(el.x,el.y,el.width,el.height);
  else if (el.type === 'circle'){ const r=Math.max(1,Math.min(el.width,el.height)/2); ctx.beginPath(); ctx.arc(el.x+el.width/2,el.y+el.height/2,r,0,Math.PI*2); ctx.stroke(); }
  else if (el.type === 'line'){ ctx.beginPath(); ctx.moveTo(el.x1,el.y1); ctx.lineTo(el.x2,el.y2); ctx.stroke(); }
  else if (el.type === 'sticky'){ ctx.fillRect(el.x,el.y,el.width,el.height); ctx.strokeRect(el.x,el.y,el.width,el.height); ctx.fillStyle='#000'; ctx.font=(el.fontSize||14)+'px sans-serif'; wrapText(el.text||'', el.x+10, el.y+24, el.width-20, (el.fontSize||14)+4); }
  ctx.globalAlpha = 1;
}
function wrapText(text,x,y,maxW,lh){ const words=String(text).split(/\\s+/); let line='', yy=y; for(const w of words){ const t=line?line+' '+w:w; if(ctx.measureText(t).width>maxW && line){ctx.fillText(line,x,yy);line=w;yy+=lh;} else line=t;} if(line)ctx.fillText(line,x,yy); }
document.getElementById('prev').onclick=()=>{ idx=Math.max(0,idx-1); draw(); };
document.getElementById('next').onclick=()=>{ idx=Math.min(els.length,idx+1); draw(); };
let timer=null;
document.getElementById('play').onclick=(e)=>{ if(timer){clearInterval(timer);timer=null;e.target.textContent='▶ Play';return;} e.target.textContent='⏸ Pause'; timer=setInterval(()=>{ if(idx>=els.length){clearInterval(timer);timer=null;return;} idx++; draw(); }, parseInt(document.getElementById('speed').value,10)); };
draw();
</script>
</body>
</html>`;
}

module.exports = { exportHtml };