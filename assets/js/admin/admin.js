import { CONFIG } from '../config.js';
import { applyTemplateEdit, summarizeEvents, QC_ITEMS } from './admin-model.js';
import { templateFor, SYNTHETIC_TEMPLATES, STAGE_SIZE, FULL_STAGE } from '../studio/templates.js';
import { createEventQueue } from '../studio/events.js';

const $ = s => document.querySelector(s);
const root = document.getElementById('admin').dataset.root;
let { products } = await (await fetch(root + 'data/products.json')).json();
const original = JSON.stringify(products);
let current = null;

// ----- tabs -----
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab; });
  if (b.dataset.tab === 'stats') renderStats();
}));

// ----- template list -----
function renderList() {
  const tbody = $('[data-products]');
  tbody.replaceChildren(...products.map(p => {
    const tr = document.createElement('tr');
    const cells = [p.name, `P${p.priority}`, p.template.status, p.template.version || '—', p.template.qc, p.template.active === false ? 'nonaktif' : 'aktif'];
    cells.forEach(c => { const td = document.createElement('td'); td.textContent = c; tr.append(td); });
    const td = document.createElement('td'); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm ghost'; b.textContent = 'Kelola';
    b.onclick = () => openProduct(p.slug); td.append(b); tr.append(td); return tr;
  }));
  $('[data-dirty]').hidden = JSON.stringify(products) === original;
}

// ----- print area editor -----
const box = $('#area-stage');
const stage = new Konva.Stage({ container: 'area-stage', width: STAGE_SIZE, height: STAGE_SIZE });
const layer = new Konva.Layer(); stage.add(layer);
let areaNode = null; const tr = new Konva.Transformer({ rotateEnabled: false, keepRatio: false, borderStroke: '#2518AE', anchorFill: '#F6F4E9', anchorStroke: '#2518AE' });
function fit() { const w = Math.min(box.parentElement.clientWidth - 8, 520); stage.width(w); stage.height(w); stage.scale({ x: w / STAGE_SIZE, y: w / STAGE_SIZE }); }
window.addEventListener('resize', fit); fit();

function openProduct(slug) {
  current = products.find(p => p.slug === slug);
  $('[data-editor]').hidden = false;
  $('[data-editor-title]').textContent = `${current.name} · ${current.template.version} · QC ${current.template.qc}`;
  $('[data-sintetis]').hidden = current.template.status !== 'sintetis-uji';
  pendingPhoto = null;
  const t = templateFor({ ...current, template: { ...current.template, active: true, status: current.template.photo ? 'foto-belum-qc' : current.template.status } })
    || { body: FULL_STAGE, printArea: { kind: 'rect', x: 350, y: 300, w: 300, h: 300 } };
  $('[data-sintetis]').hidden = current.template.status !== 'sintetis-uji';
  layer.destroyChildren();
  const b = t.body;
  if (t.photo) drawPhoto(root + (t.photo.depan || Object.values(t.photo)[0]));
  else if (SYNTHETIC_TEMPLATES[current.template.shape]) layer.add(b.kind === 'circle' ? new Konva.Circle({ x: b.x, y: b.y, radius: b.r, fill: '#ECE9DA', stroke: '#16151F', strokeWidth: 2 }) : new Konva.Rect({ x: b.x, y: b.y, width: b.w, height: b.h, cornerRadius: b.r || 0, fill: '#ECE9DA', stroke: '#16151F', strokeWidth: 2 }));
  else layer.add(new Konva.Text({ x: 0, y: 470, width: STAGE_SIZE, align: 'center', text: 'Unggah foto master untuk membuat template', fontSize: 34, fill: '#4A4858' }));
  const a = t.printArea;
  areaNode = a.kind === 'circle'
    ? new Konva.Circle({ x: a.x, y: a.y, radius: a.r, stroke: '#24B8BE', strokeWidth: 3, dash: [10, 6], fill: 'rgba(36,184,190,.12)', draggable: true })
    : new Konva.Rect({ x: a.x, y: a.y, width: a.w, height: a.h, stroke: '#24B8BE', strokeWidth: 3, dash: [10, 6], fill: 'rgba(36,184,190,.12)', draggable: true });
  layer.add(areaNode); tr.nodes([areaNode]); tr.keepRatio(a.kind === 'circle'); layer.add(tr); layer.draw();
  $('#f-active').checked = current.template.active !== false;
  $('#f-colors').value = (current.colors || []).map(c => `${c.name} ${c.hex}`).join('\n');
  const d = current.dimensions || {};
  $('#f-w').value = d.width ?? ''; $('#f-h').value = d.height ?? ''; $('#f-d').value = d.depth ?? ''; $('#f-unit').value = d.unit || 'cm';
  const qc = $('[data-qc]'); qc.replaceChildren(...QC_ITEMS.map((item, i) => {
    const l = document.createElement('label'); l.className = 'check';
    const c = document.createElement('input'); c.type = 'checkbox'; c.value = item; c.checked = (current.template.qc_checks || []).includes(item); c.id = 'qc' + i;
    const s = document.createElement('span'); s.textContent = item; l.append(c, s); return l;
  }));
  $('[data-msg]').textContent = '';
  $('[data-history]').replaceChildren(...(current.template.history || []).slice().reverse().map(h => { const li = document.createElement('li'); li.textContent = `${new Date(h.at).toLocaleString('id-ID')} · ${h.changes.join(', ')} · ${h.version}`; return li; }));
}

// Foto master lokal: tampil sebagai latar untuk mengatur area cetak, lalu diunduh sebagai templates/<slug>-<sisi>.png
// untuk di-commit bersama products.json. Tidak diunggah ke server mana pun.
let pendingPhoto = null;
function drawPhoto(src) {
  const img = new Image();
  img.onload = () => {
    const s = Math.min(STAGE_SIZE / img.naturalWidth, STAGE_SIZE / img.naturalHeight);
    const k = new Konva.Image({ image: img, width: img.naturalWidth * s, height: img.naturalHeight * s, x: (STAGE_SIZE - img.naturalWidth * s) / 2, y: (STAGE_SIZE - img.naturalHeight * s) / 2 });
    layer.add(k); k.moveToBottom(); layer.draw();
  };
  img.src = src;
}
$('#f-photo')?.addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file || !current) return;
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const { validateUpload } = await import('../studio/validate.js');
  const v = validateUpload({ bytes: head, size: file.size, name: file.name }, { maxBytes: CONFIG.maxUploadBytes });
  if (!v.ok) { $('[data-msg]').textContent = v.errors[0]; return; }
  const side = $('#f-photo-side').value;
  const url = URL.createObjectURL(file);
  layer.find('Text').forEach(n => n.destroy());
  layer.find('Image').forEach(n => n.destroy());
  drawPhoto(url);
  pendingPhoto = { side, path: `templates/${current.slug}-${side}.png`, url };
  $('[data-msg]').textContent = `Foto ${side} dimuat. Atur area cetak, lalu Terapkan. File akan diunduh sebagai ${pendingPhoto.path}.`;
});
async function downloadPhoto(p) {
  const img = new Image(); img.src = p.url; await img.decode();
  const s = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = p.path.split('/').pop(); a.click();
}

function readArea() {
  const sx = areaNode.scaleX(), sy = areaNode.scaleY(); const round = n => Math.round(n);
  if (areaNode.className === 'Circle') return { kind: 'circle', x: round(areaNode.x()), y: round(areaNode.y()), r: round(areaNode.radius() * sx) };
  return { kind: 'rect', x: round(areaNode.x()), y: round(areaNode.y()), w: round(areaNode.width() * sx), h: round(areaNode.height() * sy) };
}

$('[data-apply]').addEventListener('click', async () => {
  const edit = { active: $('#f-active').checked };
  const before = (templateFor({ ...current, template: { ...current.template, active: true, status: current.template.photo ? 'foto-belum-qc' : current.template.status } }) || {}).printArea;
  const area = readArea();
  if (JSON.stringify(area) !== JSON.stringify(before)) edit.printArea = area;
  const colorLines = $('#f-colors').value.split('\n').map(s => s.trim()).filter(Boolean);
  const colors = colorLines.map(l => { const m = /^(.*?)\s+(#[0-9a-f]{6})$/i.exec(l); return m ? { name: m[1].trim(), hex: m[2].toUpperCase() } : { name: l, hex: '' }; });
  if (JSON.stringify(colors.length ? colors : null) !== JSON.stringify(current.colors)) edit.colors = colors.length ? colors : null;
  const w = $('#f-w').value, h = $('#f-h').value;
  const dims = w || h ? { width: w, height: h, depth: $('#f-d').value || null, unit: $('#f-unit').value } : null;
  if (JSON.stringify(dims) !== JSON.stringify(current.dimensions) && (dims || current.dimensions)) edit.dimensions = dims;
  const checks = [...document.querySelectorAll('[data-qc] input:checked')].map(c => c.value);
  edit.qc = { checks, approved: $('#f-approve').checked };
  if (pendingPhoto) { edit.photo = { ...(current.template.photo || {}), [pendingPhoto.side]: pendingPhoto.path }; edit.printArea = area; }
  const r = applyTemplateEdit(products, current.slug, edit, { actor: 'admin-uji' });
  $('[data-msg]').textContent = r.ok ? `Diterapkan: ${r.changes.join(', ')}. Unduh products.json untuk ditinjau dan di-commit.` : r.error;
  if (r.ok) { if (pendingPhoto) await downloadPhoto(pendingPhoto); products = r.products; openProduct(current.slug); renderList(); }
});

$('[data-download]').addEventListener('click', async () => {
  const base = await (await fetch(root + 'data/products.json')).json();
  const blob = new Blob([JSON.stringify({ ...base, products }, null, 1) + '\n'], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'products.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

// ----- stats -----
function renderStats() {
  const s = summarizeEvents(createEventQueue(localStorage).all());
  const out = $('[data-stats]');
  const label = { registration_started: 'Registrasi dimulai', registration_verified: 'Registrasi terverifikasi', product_viewed: 'Produk dilihat', mockup_created: 'Mockup dibuat', variant_selected: 'Varian dipilih', mockup_saved: 'Mockup disimpan', mockup_downloaded: 'Mockup diunduh', quote_requested: 'Permintaan penawaran' };
  out.innerHTML = '';
  const head = document.createElement('p'); head.className = 'note';
  head.textContent = `${s.total} event di perangkat ini, ${s.simulated} di antaranya data simulasi (lingkungan ${CONFIG.environment}). Statistik produksi berasal dari gateway setelah pencatatan server disetujui.`;
  out.append(head);
  const grid = document.createElement('div'); grid.className = 'grid g4';
  for (const [k, l] of Object.entries(label)) {
    const c = document.createElement('div'); c.className = 'card';
    const n = document.createElement('div'); n.className = 'kpi'; n.style.fontSize = '40px'; n.style.color = 'var(--blue)'; n.textContent = s.byType[k] || 0;
    const t = document.createElement('div'); t.className = 'hint'; t.textContent = l; c.append(n, t); grid.append(c);
  }
  out.append(grid);
  const p = document.createElement('p'); p.style.marginTop = '16px';
  p.textContent = 'Per produk: ' + (Object.entries(s.byProduct).map(([k, v]) => `${k} ${v}`).join(' · ') || 'belum ada');
  out.append(p);
}

renderList();
