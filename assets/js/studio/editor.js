// TS Mockup Studio — editor 2D (Konva, rendering lokal di browser, tanpa API generator gambar).
import { CONFIG } from '../config.js';
import { createHistory } from './history.js';
import { validateUpload } from './validate.js';
import { drawWatermark } from './watermark.js';
import { makeEvent, createEventQueue } from './events.js';
import { readSession } from './session.js';
import { saveProject, loadProject } from './project-store.js';
import { STAGE_SIZE, TEST_COLORS, templateFor, insidePrintArea } from './templates.js';
import { webglAvailable } from './viewer3d-support.js';

const $ = s => document.querySelector(s);
const root = document.getElementById('studio').dataset.root;
const session = readSession();
if (!session) { $('[data-gate]').hidden = false; throw new Error('no-session'); }
$('[data-app]').hidden = false;

const queue = createEventQueue(localStorage);
const log = (type, props = {}) => queue.add(makeEvent(type, props, { environment: CONFIG.environment }));

const { products } = await (await fetch(root + 'data/products.json')).json();
const { models } = await (await fetch(root + 'data/models.json')).json().catch(() => ({ models: [] }));
const editable = products.filter(p => templateFor(p));

// ---------- state ----------
// nodes: { id, type: image|text|rect|circle, x, y, width, height, rotation, fill, text, asset }
// assets: { assetId: dataURL } disimpan terpisah agar riwayat undo tidak menggandakan gambar besar.
let state = { id: crypto.randomUUID(), product: editable[0]?.slug, color: TEST_COLORS[0], view: 'depan', views: {} };
let assets = {};
let selectedId = null;
let created = false;
const history = createHistory(60);

const productOf = () => products.find(p => p.slug === state.product);
const tpl = () => templateFor(productOf());
const nodesOf = () => (state.views[state.view] ||= []);
const snapshot = () => JSON.stringify(state);

// ---------- stage ----------
const container = $('#stage');
const stage = new Konva.Stage({ container: 'stage', width: STAGE_SIZE, height: STAGE_SIZE });
const productLayer = new Konva.Layer({ listening: false });
const designLayer = new Konva.Layer();
const lightLayer = new Konva.Layer({ listening: false });
const guideLayer = new Konva.Layer({ listening: false });
stage.add(productLayer, designLayer, lightLayer, guideLayer);
const designGroup = new Konva.Group();
designLayer.add(designGroup);
const transformer = new Konva.Transformer({ rotateEnabled: true, borderStroke: '#24B8BE', anchorStroke: '#2518AE', anchorFill: '#F6F4E9', anchorSize: 12, padding: 4 });
designLayer.add(transformer);

function fit() {
  const w = Math.min(container.parentElement.clientWidth - 16, 760);
  const s = w / STAGE_SIZE;
  stage.width(w); stage.height(w); stage.scale({ x: s, y: s });
}
window.addEventListener('resize', fit);

function clipTo(area) {
  return ctx => {
    if (area.kind === 'circle') ctx.arc(area.x, area.y, area.r, 0, Math.PI * 2);
    else ctx.rect(area.x, area.y, area.w, area.h);
  };
}

// Foto master diwarnai ulang tanpa mengubah bayangan: multiply warna, lalu kembalikan transparansi foto.
const photoCache = new Map();
function loadPhoto(src) {
  if (!photoCache.has(src)) photoCache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = root + src; }));
  return photoCache.get(src);
}
function tinted(img, color) {
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0);
  return c;
}
async function drawPhoto(t) {
  const img = await loadPhoto(t.photo[state.view] || Object.values(t.photo)[0]);
  const s = Math.min(STAGE_SIZE / img.naturalWidth, STAGE_SIZE / img.naturalHeight);
  const box = { width: img.naturalWidth * s, height: img.naturalHeight * s };
  box.x = (STAGE_SIZE - box.width) / 2; box.y = (STAGE_SIZE - box.height) / 2;
  productLayer.add(new Konva.Rect({ width: STAGE_SIZE, height: STAGE_SIZE, fill: '#ECE9DA' }));
  productLayer.add(new Konva.Image({ image: state.color.toUpperCase() === '#F6F4E9' ? img : tinted(img, state.color), ...box }));
  // Lipatan dan bayangan foto ikut menimpa desain agar terlihat menempel di material.
  lightLayer.add(new Konva.Image({ image: img, ...box, opacity: 0.35, globalCompositeOperation: 'multiply', listening: false }));
}

function drawProduct() {
  const t = tpl();
  productLayer.destroyChildren(); lightLayer.destroyChildren(); guideLayer.destroyChildren();
  if (!t) return;
  if (t.photo) {
    drawPhoto(t).then(() => { productLayer.batchDraw(); lightLayer.batchDraw(); }).catch(() => { $('[data-template-note]').textContent = 'Foto master gagal dimuat.'; });
    const a = t.printArea; const guide = { stroke: '#24B8BE', dash: [10, 8], strokeWidth: 2 };
    guideLayer.add(a.kind === 'circle' ? new Konva.Circle({ x: a.x, y: a.y, radius: a.r, ...guide }) : new Konva.Rect({ x: a.x, y: a.y, width: a.w, height: a.h, ...guide }));
    guideLayer.visible($('[data-toggle-area]').checked);
    designGroup.clipFunc(clipTo(a));
    return;
  }
  productLayer.add(new Konva.Rect({ width: STAGE_SIZE, height: STAGE_SIZE, fill: '#ECE9DA' }));
  const b = t.body;
  const shadow = { shadowColor: '#16151F', shadowBlur: 40, shadowOpacity: 0.22, shadowOffset: { x: 0, y: 18 } };
  const body = b.kind === 'circle'
    ? new Konva.Circle({ x: b.x, y: b.y, radius: b.r, fill: state.color, stroke: 'rgba(22,21,31,.18)', strokeWidth: 2, ...shadow })
    : new Konva.Rect({ x: b.x, y: b.y, width: b.w, height: b.h, cornerRadius: b.r, fill: state.color, stroke: 'rgba(22,21,31,.18)', strokeWidth: 2, ...shadow });
  productLayer.add(body);
  for (const h of t.hardware) {
    if (h.kind === 'ring') productLayer.add(new Konva.Circle({ x: h.x, y: h.y, radius: h.r, stroke: '#9A9AA3', strokeWidth: h.stroke }));
    if (h.kind === 'slot') productLayer.add(new Konva.Rect({ x: h.x, y: h.y, width: h.w, height: h.h, cornerRadius: h.h / 2, fill: '#ECE9DA', stroke: 'rgba(22,21,31,.2)' }));
  }
  // Lapisan cahaya dan bayangan di atas desain agar terlihat menempel pada material.
  const lightProps = { listening: false, globalCompositeOperation: 'multiply', opacity: 0.55 };
  const grad = { fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 1000, y: 1000 }, fillLinearGradientColorStops: [0, 'rgba(255,255,255,1)', 0.55, 'rgba(236,233,218,1)', 1, 'rgba(190,188,178,1)'] };
  lightLayer.add(b.kind === 'circle' ? new Konva.Circle({ x: b.x, y: b.y, radius: b.r, ...grad, ...lightProps }) : new Konva.Rect({ x: b.x, y: b.y, width: b.w, height: b.h, cornerRadius: b.r, ...grad, ...lightProps }));
  if (t.gloss) {
    const gl = { listening: false, opacity: 0.35, fillLinearGradientStartPoint: { x: 0, y: 0 }, fillLinearGradientEndPoint: { x: 0, y: 400 }, fillLinearGradientColorStops: [0, 'rgba(255,255,255,.9)', 1, 'rgba(255,255,255,0)'] };
    lightLayer.add(b.kind === 'circle' ? new Konva.Circle({ x: b.x - b.r * 0.2, y: b.y - b.r * 0.35, radius: b.r * 0.55, ...gl }) : new Konva.Rect({ x: b.x + 20, y: b.y + 20, width: b.w * 0.45, height: b.h * 0.5, cornerRadius: b.r, ...gl }));
  }
  const a = t.printArea;
  const guide = { stroke: '#24B8BE', dash: [10, 8], strokeWidth: 2 };
  guideLayer.add(a.kind === 'circle' ? new Konva.Circle({ x: a.x, y: a.y, radius: a.r, ...guide }) : new Konva.Rect({ x: a.x, y: a.y, width: a.w, height: a.h, ...guide }));
  guideLayer.visible($('[data-toggle-area]').checked);
  designGroup.clipFunc(clipTo(a));
}

// ---------- nodes ----------
const imageCache = new Map();
function loadImage(assetId) {
  if (imageCache.has(assetId)) return imageCache.get(assetId);
  const p = new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = assets[assetId]; });
  imageCache.set(assetId, p); return p;
}

async function render() {
  drawProduct();
  designGroup.destroyChildren();
  for (const n of nodesOf()) {
    let k;
    const common = { id: n.id, x: n.x, y: n.y, rotation: n.rotation || 0, draggable: true };
    if (n.type === 'image') k = new Konva.Image({ ...common, image: await loadImage(n.asset), width: n.width, height: n.height });
    else if (n.type === 'text') k = new Konva.Text({ ...common, text: n.text, fontSize: n.fontSize || 64, fontFamily: 'Montserrat', fontStyle: '800', fill: n.fill, width: n.width, align: 'center' });
    else if (n.type === 'rect') k = new Konva.Rect({ ...common, width: n.width, height: n.height, fill: n.fill });
    else if (n.type === 'circle') k = new Konva.Ellipse({ ...common, radiusX: n.width / 2, radiusY: n.height / 2, fill: n.fill });
    if (!k) continue;
    k.on('dragend transformend', () => commitNode(k, n));
    k.on('mousedown touchstart', () => select(n.id));
    designGroup.add(k);
  }
  select(selectedId && nodesOf().some(n => n.id === selectedId) ? selectedId : null);
  renderSide();
  designLayer.batchDraw();
}

function commitNode(k, n) {
  const sx = k.scaleX(), sy = k.scaleY();
  n.x = k.x(); n.y = k.y(); n.rotation = Math.round(k.rotation());
  if (n.type === 'text') { n.width = Math.max(40, k.width() * sx); n.fontSize = Math.max(10, (n.fontSize || 64) * sy); }
  else if (n.type === 'circle') { n.width = Math.max(10, k.radiusX() * 2 * sx); n.height = Math.max(10, k.radiusY() * 2 * sy); }
  else { n.width = Math.max(10, k.width() * sx); n.height = Math.max(10, k.height() * sy); }
  k.scale({ x: 1, y: 1 });
  change();
}

function select(id) {
  selectedId = id;
  const k = id ? designGroup.findOne('#' + id) : null;
  const n = nodesOf().find(x => x.id === id);
  transformer.nodes(k ? [k] : []);
  // Artwork dan logo selalu terkunci proporsinya agar tidak terdistorsi.
  transformer.keepRatio(n?.type === 'image' || n?.type === 'text');
  transformer.enabledAnchors(n?.type === 'image' || n?.type === 'text' ? ['top-left', 'top-right', 'bottom-left', 'bottom-right'] : undefined);
  const props = $('[data-props]');
  props.hidden = !n;
  if (n) {
    $('#p-color').value = n.fill || '#2518AE';
    $('#p-color').disabled = n.type === 'image';
    document.querySelectorAll('[data-text-only]').forEach(el => { el.hidden = n.type !== 'text'; });
    $('#p-text').value = n.text || '';
    $('#p-rot').value = n.rotation || 0;
  }
  renderLayers();
}

function change() {
  if (!created) { created = true; log('mockup_created', { product_id: state.product, template_version: productOf()?.template.version }); }
  history.push(snapshot());
  $('[data-save-state]').textContent = 'Belum disimpan';
  updateUndo();
  render().then(refresh3d);
}

function updateUndo() {
  $('[data-act=undo]').disabled = !history.canUndo;
  $('[data-act=redo]').disabled = !history.canRedo;
  const btn3d = $('[data-act=toggle3d]'); if (btn3d) btn3d.hidden = !modelOf();
}

function restore(json) {
  if (!json) return;
  state = JSON.parse(json);
  updateUndo(); render();
}

function addNode(n) {
  const a = tpl().printArea;
  const cx = a.kind === 'circle' ? a.x : a.x + a.w / 2, cy = a.kind === 'circle' ? a.y : a.y + a.h / 2;
  const node = { id: 'n' + crypto.randomUUID().slice(0, 8), rotation: 0, ...n };
  node.x ??= cx - node.width / 2; node.y ??= cy - (node.height || node.fontSize || 60) / 2;
  nodesOf().push(node);
  selectedId = node.id;
  change();
}

// ---------- side panel ----------
function renderSide() {
  const sel = $('#product');
  if (!sel.options.length) {
    for (const p of products) {
      const o = new Option(p.name + (templateFor(p) ? '' : ' (butuh aset)'), p.slug);
      o.disabled = !templateFor(p);
      sel.add(o);
    }
  }
  sel.value = state.product;
  const tv = productOf().template;
  $('[data-template-note]').textContent = tv.status === 'aktif' ? `Template ${tv.version}, lulus QC.`
    : tv.status === 'foto-belum-qc' ? `Template foto ${tv.version}, belum lulus QC.`
    : `Template sintetis ${tv.version}, belum QC. Bentuk dan ukuran bukan spesifikasi resmi.`;
  const views = $('[data-views]');
  views.replaceChildren(...tpl().views.map(v => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm ' + (v === state.view ? '' : 'ghost'); b.textContent = v[0].toUpperCase() + v.slice(1);
    b.onclick = () => { state.view = v; selectedId = null; render(); };
    return b;
  }));
  const sw = $('[data-product-colors]');
  sw.replaceChildren(...TEST_COLORS.map(c => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch' + (c === state.color ? ' on' : ''); b.style.background = c; b.setAttribute('aria-label', 'Warna uji ' + c);
    b.onclick = () => { state.color = c; log('variant_selected', { product_id: state.product, template_version: productOf().template.version, variant: c }); change(); };
    return b;
  }));
}

function renderLayers() {
  const ol = $('[data-layers]');
  const area = tpl()?.printArea;
  const labels = { image: 'Artwork', text: 'Teks', rect: 'Kotak', circle: 'Lingkaran' };
  ol.replaceChildren(...[...nodesOf()].reverse().map(n => {
    const li = document.createElement('li');
    const b = document.createElement('button'); b.type = 'button'; b.className = n.id === selectedId ? 'on' : '';
    const c = { x: n.x + (n.width || 0) / 2, y: n.y + (n.height || n.fontSize || 0) / 2 };
    const out = area && !insidePrintArea(area, c.x, c.y);
    b.textContent = labels[n.type] + (n.type === 'text' ? ': ' + n.text.slice(0, 18) : '') + (out ? ' · di luar area cetak' : '');
    b.onclick = () => select(n.id);
    li.append(b); return li;
  }));
  if (!nodesOf().length) { const li = document.createElement('li'); li.className = 'hint'; li.textContent = 'Belum ada objek. Unggah artwork atau tambah teks.'; ol.append(li); }
}

// ---------- actions ----------
$('#product').addEventListener('change', e => {
  state.product = e.target.value; state.view = 'depan'; state.views = {}; selectedId = null;
  if (!panel3d.hidden) close3d();
  log('product_viewed', { product_id: state.product, template_version: productOf().template.version });
  change();
});

$('#upload').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = '';
  const errBox = $('[data-upload-err]'); errBox.textContent = '';
  if (!file) return;
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  let v = validateUpload({ bytes: head, size: file.size, name: file.name }, { maxBytes: CONFIG.maxUploadBytes });
  if (!v.ok) { errBox.textContent = v.errors[0]; return; }
  const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  const assetId = 'a' + crypto.randomUUID().slice(0, 8);
  assets[assetId] = url;
  let img;
  try { img = await loadImage(assetId); } catch { delete assets[assetId]; errBox.textContent = 'Gambar tidak dapat dibaca.'; return; }
  v = validateUpload({ bytes: head, size: file.size, name: file.name }, { maxPixels: CONFIG.maxUploadPixels }, { width: img.naturalWidth, height: img.naturalHeight });
  if (!v.ok) { delete assets[assetId]; imageCache.delete(assetId); errBox.textContent = v.errors[0]; return; }
  const a = tpl().printArea;
  const boxW = (a.kind === 'circle' ? a.r * 2 : a.w) * 0.7, boxH = (a.kind === 'circle' ? a.r * 2 : a.h) * 0.7;
  const s = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
  addNode({ type: 'image', asset: assetId, width: img.naturalWidth * s, height: img.naturalHeight * s });
});

document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => {
  const t = b.dataset.add;
  if (t === 'text') addNode({ type: 'text', text: 'Teks Anda', fill: '#2518AE', fontSize: 64, width: Math.min(400, tpl().printArea.w || 400) });
  if (t === 'rect') addNode({ type: 'rect', fill: '#24B8BE', width: 160, height: 100 });
  if (t === 'circle') addNode({ type: 'circle', fill: '#F46B35', width: 140, height: 140 });
}));

const sel = () => nodesOf().find(n => n.id === selectedId);
$('#p-color').addEventListener('change', e => { const n = sel(); if (n) { n.fill = e.target.value; change(); } });
$('#p-text').addEventListener('change', e => { const n = sel(); if (n) { n.text = e.target.value.slice(0, 120) || ' '; change(); } });
$('#p-rot').addEventListener('change', e => { const n = sel(); if (n) { n.rotation = Number(e.target.value); change(); } });

document.addEventListener('click', async e => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  const list = nodesOf(); const i = list.findIndex(n => n.id === selectedId);
  if (act === 'undo') restore(history.undo());
  if (act === 'redo') restore(history.redo());
  if (act === 'del' && i >= 0) { list.splice(i, 1); selectedId = null; change(); }
  if (act === 'up' && i >= 0 && i < list.length - 1) { [list[i], list[i + 1]] = [list[i + 1], list[i]]; change(); }
  if (act === 'down' && i > 0) { [list[i], list[i - 1]] = [list[i - 1], list[i]]; change(); }
  if (act === 'toggle3d') { if (panel3d.hidden) await open3d(); else close3d(); }
  if (act === 'save') await save();
  if (act === 'quote') await requestQuote();
  if (act === 'download') await download();
});
document.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea,select')) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); restore(e.shiftKey ? history.redo() : history.undo()); }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); restore(history.redo()); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) { const l = nodesOf(); l.splice(l.findIndex(n => n.id === selectedId), 1); selectedId = null; change(); }
});
$('[data-toggle-area]').addEventListener('change', e => { guideLayer.visible(e.target.checked); guideLayer.batchDraw(); });
stage.on('mousedown touchstart', e => { if (e.target === stage || e.target.getLayer() === productLayer) select(null); });

// Ekspor: sembunyikan panduan dan seleksi, render resolusi tinggi, lalu bubuhkan watermark.
async function exportCanvas(pixelRatio) {
  const guides = guideLayer.visible();
  transformer.nodes([]); guideLayer.visible(false);
  const scale = stage.scaleX();
  const src = stage.toCanvas({ pixelRatio: pixelRatio / scale });
  guideLayer.visible(guides); select(selectedId);
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d'); ctx.drawImage(src, 0, 0);
  drawWatermark(ctx, c.width, c.height, { text: CONFIG.watermarkText });
  return c;
}

async function save() {
  const thumb = (await exportCanvas(0.32)).toDataURL('image/jpeg', 0.8);
  const used = new Set(Object.values(state.views).flat().filter(n => n.type === 'image').map(n => n.asset));
  const keep = Object.fromEntries(Object.entries(assets).filter(([k]) => used.has(k)));
  await saveProject(session.token, { id: state.id, title: `${productOf().name} · ${new Date().toLocaleDateString('id-ID')}`, product: state.product, template_version: productOf().template.version, state, assets: keep, thumb });
  $('[data-save-state]').textContent = 'Tersimpan di perangkat ini';
  log('mockup_saved', { product_id: state.product, template_version: productOf().template.version });
}

async function download() {
  const c = await exportCanvas(2.4); // 2400 x 2400 px
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `TS-PROJECTX-preview-${state.product}-${state.view}.png`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  log('mockup_downloaded', { product_id: state.product, template_version: productOf().template.version, view: state.view });
}

// Permintaan penawaran: simpan proyek, lalu buka WhatsApp admin dengan pesan berisi produk dan ID mockup.
// Gambar tidak dikirim otomatis; konsumen melampirkan preview yang diunduh. Harga hanya dari admin (Pricing Engine).
async function requestQuote() {
  await save();
  const note = $('[data-quote-note]');
  const msg = `Halo TS PROJECTX, saya ingin minta penawaran untuk ${productOf().name}. ID mockup: ${state.id.slice(0, 8)}. Preview akan saya lampirkan.`;
  log('quote_requested', { product_id: state.product, template_version: productOf().template.version });
  note.hidden = false;
  if (/^62\d{8,13}$/.test(CONFIG.whatsappAdmin)) {
    note.textContent = 'Membuka WhatsApp admin. Lampirkan file preview yang sudah diunduh.';
    location.href = `https://wa.me/${CONFIG.whatsappAdmin}?text=${encodeURIComponent(msg)}`;
  } else {
    note.textContent = 'Nomor WhatsApp admin belum dikonfigurasi di lingkungan ini. Mockup sudah tersimpan; permintaan penawaran tercatat sebagai uji.';
  }
}

// ---------- 3D ----------
// Desain 2D dipakai langsung sebagai tekstur area cetak model 3D, jadi artwork tidak diolah ulang.
let viewer = null;
const panel3d = $('[data-3d]');
const modelOf = () => models.find(m => m.slug === state.product);

async function printCanvas(view, size = 2048) {
  const prev = state.view;
  if (view !== prev) { state.view = view; await render(); }
  const a = tpl().printArea;
  const s = stage.scaleX();
  const box = a.kind === 'circle' ? { x: a.x - a.r, y: a.y - a.r, w: a.r * 2, h: a.r * 2 } : { x: a.x, y: a.y, w: a.w, h: a.h };
  transformer.nodes([]);
  const ratio = size / (Math.max(box.w, box.h) * s);
  const art = designLayer.toCanvas({ x: box.x * s, y: box.y * s, width: box.w * s, height: box.h * s, pixelRatio: ratio });
  const out = document.createElement('canvas'); out.width = art.width; out.height = art.height;
  const ctx = out.getContext('2d'); ctx.fillStyle = state.color; ctx.fillRect(0, 0, out.width, out.height); ctx.drawImage(art, 0, 0);
  if (view !== prev) { state.view = prev; await render(); } else select(selectedId);
  return out;
}

async function refresh3d() {
  if (!viewer || panel3d.hidden) return;
  const m = modelOf();
  viewer.setColor(state.color);
  viewer.setArtwork(m.printMesh, await printCanvas('depan'));
  if (m.backMesh && tpl().views.includes('belakang')) viewer.setArtwork(m.backMesh, await printCanvas('belakang'));
}

async function open3d() {
  const note = $('[data-3d-note]');
  const m = modelOf();
  panel3d.hidden = false; $('.stage-wrap').hidden = true;
  if (!m) { note.textContent = 'Model 3D untuk produk ini belum tersedia. Gunakan tampilan 2D.'; return; }
  if (!webglAvailable()) { note.textContent = 'Perangkat ini tidak mendukung tampilan 3D. Tampilan 2D tetap bisa dipakai.'; return; }
  note.textContent = `Model 3D sintetis ${m.version}, belum QC. Bentuk dan ukuran bukan spesifikasi resmi.`;
  try {
    const { createViewer } = await import('./viewer3d.js');
    viewer?.dispose();
    viewer = createViewer($('[data-3d-canvas]'), { onError: () => { note.textContent = 'Tampilan 3D berhenti. Muat ulang halaman atau gunakan 2D.'; } });
    await viewer.load(root + m.file, { wrap: Boolean(tpl().unrolled) });
    await refresh3d();
    log('product_viewed', { product_id: state.product, template_version: m.version, mode: '3d' });
  } catch { note.textContent = 'Model 3D gagal dimuat. Tampilan 2D tetap bisa dipakai.'; }
}

function close3d() {
  viewer?.dispose(); viewer = null;
  panel3d.hidden = true; $('.stage-wrap').hidden = false;
}

panel3d?.addEventListener('click', async e => {
  const v = e.target.closest('[data-view3d]')?.dataset.view3d;
  if (v && viewer) viewer.setView(v);
  const z = e.target.closest('[data-zoom]')?.dataset.zoom;
  if (z && viewer) viewer.zoom(Number(z));
  if (e.target.closest('[data-act3d=download]') && viewer) {
    const c = viewer.snapshot(2048);
    drawWatermark(c.getContext('2d'), c.width, c.height, { text: CONFIG.watermarkText });
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `TS-PROJECTX-preview-3d-${state.product}.png`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    log('mockup_downloaded', { product_id: state.product, template_version: modelOf()?.version, mode: '3d' });
  }
  if (e.target.closest('[data-act3d=close]')) close3d();
});

// ---------- start ----------
const openId = decodeURIComponent(location.hash.slice(1));
if (openId) {
  const p = await loadProject(session.token, openId).catch(() => null);
  if (p) { state = p.state; assets = p.assets || {}; created = true; }
}
if (!editable.length) { $('[data-app]').innerHTML = '<p class="note">Belum ada template yang bisa dipakai.</p>'; }
else {
  fit();
  history.init(snapshot());
  log('product_viewed', { product_id: state.product, template_version: productOf().template.version });
  render();
}
