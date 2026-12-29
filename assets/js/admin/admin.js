import { CONFIG } from '../config.js';
import { applyTemplateEdit, summarizeEvents, QC_ITEMS } from './admin-model.js';
import { templateFor, SYNTHETIC_TEMPLATES, STAGE_SIZE } from '../studio/templates.js';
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
    b.disabled = !SYNTHETIC_TEMPLATES[p.template.shape];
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
  const t = templateFor({ ...current, template: { ...current.template, active: true } });
  layer.destroyChildren();
  const b = t.body;
  layer.add(b.kind === 'circle' ? new Konva.Circle({ x: b.x, y: b.y, radius: b.r, fill: '#ECE9DA', stroke: '#16151F', strokeWidth: 2 }) : new Konva.Rect({ x: b.x, y: b.y, width: b.w, height: b.h, cornerRadius: b.r || 0, fill: '#ECE9DA', stroke: '#16151F', strokeWidth: 2 }));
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

function readArea() {
  const sx = areaNode.scaleX(), sy = areaNode.scaleY(); const round = n => Math.round(n);
  if (areaNode.className === 'Circle') return { kind: 'circle', x: round(areaNode.x()), y: round(areaNode.y()), r: round(areaNode.radius() * sx) };
  return { kind: 'rect', x: round(areaNode.x()), y: round(areaNode.y()), w: round(areaNode.width() * sx), h: round(areaNode.height() * sy) };
}

$('[data-apply]').addEventListener('click', () => {
  const edit = { active: $('#f-active').checked };
  const before = templateFor({ ...current, template: { ...current.template, active: true } }).printArea;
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
  const r = applyTemplateEdit(products, current.slug, edit, { actor: 'admin-uji' });
  $('[data-msg]').textContent = r.ok ? `Diterapkan: ${r.changes.join(', ')}. Unduh products.json untuk ditinjau dan di-commit.` : r.error;
  if (r.ok) { products = r.products; openProduct(current.slug); renderList(); }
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
