// Logika pengelolaan template untuk admin (murni, bisa diuji). Admin menghasilkan perubahan data/products.json
// yang ditinjau dan di-commit lewat GitHub; tidak ada penulisan langsung ke produksi dari browser.
import { SYNTHETIC_TEMPLATES, STAGE_SIZE, FULL_STAGE } from '../studio/templates.js';

const HEX = /^#[0-9A-F]{6}$/i;
export const QC_ITEMS = Object.freeze([
  'Foto master sesuai produk aktual', 'Area cetak sesuai spesifikasi produksi', 'Pilihan warna sesuai katalog resmi',
  'Dimensi dikonfirmasi Owner', 'Uji artwork: logo dan teks tidak terdistorsi', 'Uji tampilan ponsel'
]);

function bumpVersion(v) {
  const m = /^(uji|v)-?(\d+)\.(\d+)$/.exec(v || '');
  if (!m) return 'uji-0.1';
  return `${m[1]}-${m[2]}.${Number(m[3]) + 1}`;
}

export function validatePrintArea(shape, area) {
  const body = shape === 'photo' ? FULL_STAGE : SYNTHETIC_TEMPLATES[shape]?.body;
  if (!body) return 'Bentuk template tidak dikenal.';
  if (!area || !['rect', 'circle'].includes(area.kind)) return 'Jenis area cetak tidak valid.';
  const nums = area.kind === 'circle' ? [area.x, area.y, area.r] : [area.x, area.y, area.w, area.h];
  if (!nums.every(n => Number.isFinite(n) && n >= 0 && n <= STAGE_SIZE)) return 'Koordinat area cetak tidak valid.';
  if (area.kind === 'rect' && (area.w < 20 || area.h < 20)) return 'Area cetak terlalu kecil.';
  const inside = body.kind === 'circle'
    ? (area.kind === 'circle' ? Math.hypot(area.x - body.x, area.y - body.y) + area.r <= body.r : false)
    : (area.kind === 'rect' ? area.x >= body.x && area.y >= body.y && area.x + area.w <= body.x + body.w && area.y + area.h <= body.y + body.h
      : area.x - area.r >= body.x && area.y - area.r >= body.y && area.x + area.r <= body.x + body.w && area.y + area.r <= body.y + body.h);
  return inside ? null : 'Area cetak keluar dari badan produk.';
}

// edit: { printArea?, colors?, dimensions?, active?, qc?: { checks: string[], approved: boolean } }
export function applyTemplateEdit(products, slug, edit, { actor = 'admin', now = () => new Date() } = {}) {
  const list = structuredClone(products);
  const p = list.find(x => x.slug === slug);
  if (!p) return { ok: false, error: 'Produk tidak ditemukan.' };
  const t = p.template;
  const changes = [];
  if (edit.photo) {
    // Foto master per sisi; file disimpan di templates/ dan di-commit bersama products.json.
    const sides = Object.entries(edit.photo);
    if (!sides.length || !sides.every(([side, path]) => ['depan', 'belakang', 'samping'].includes(side) && /^templates\/[a-z0-9-]+\.(png|webp|jpg)$/.test(path))) return { ok: false, error: 'Foto master harus berupa file di folder templates/.' };
    t.photo = edit.photo; t.status = 'foto-belum-qc'; t.qc = 'belum'; changes.push('foto master');
    if (!edit.printArea && !t.printArea) return { ok: false, error: 'Atur area cetak pada foto master.' };
  }
  if (edit.printArea) {
    const err = validatePrintArea(t.photo ? 'photo' : t.shape, edit.printArea);
    if (err) return { ok: false, error: err };
    t.printArea = edit.printArea; changes.push('area cetak');
  }
  if (edit.colors !== undefined) {
    if (edit.colors !== null && (!Array.isArray(edit.colors) || !edit.colors.every(c => HEX.test(c?.hex) && typeof c.name === 'string' && c.name.trim()))) return { ok: false, error: 'Warna harus berisi nama dan kode #RRGGBB.' };
    p.colors = edit.colors; changes.push('warna');
  }
  if (edit.dimensions !== undefined) {
    const d = edit.dimensions;
    if (d !== null && !(Number(d.width) > 0 && Number(d.height) > 0 && ['mm', 'cm'].includes(d.unit))) return { ok: false, error: 'Dimensi harus angka positif dengan satuan mm atau cm.' };
    p.dimensions = d && { width: Number(d.width), height: Number(d.height), depth: d.depth ? Number(d.depth) : null, unit: d.unit }; changes.push('dimensi');
  }
  if (edit.active !== undefined) { t.active = Boolean(edit.active); changes.push(t.active ? 'diaktifkan' : 'dinonaktifkan'); }
  if (edit.qc) {
    const checks = edit.qc.checks.filter(c => QC_ITEMS.includes(c));
    const complete = QC_ITEMS.every(c => checks.includes(c));
    if (edit.qc.approved && !complete) return { ok: false, error: 'Semua butir QC wajib dicentang sebelum disetujui.' };
    if (edit.qc.approved && t.status === 'sintetis-uji') return { ok: false, error: 'Template sintetis tidak bisa lulus QC. Unggah aset master resmi terlebih dahulu.' };
    t.qc = edit.qc.approved ? 'lulus' : complete ? 'siap-ditinjau' : 'belum'; t.qc_checks = checks; changes.push('QC');
    if (t.qc === 'lulus' && t.status === 'foto-belum-qc') t.status = 'aktif';
  }
  if (!changes.length) return { ok: false, error: 'Tidak ada perubahan.' };
  if (edit.printArea || edit.photo) { t.version = t.photo && !/^v-/.test(t.version || '') ? 'v-0.1' : bumpVersion(t.version); if (t.qc === 'lulus') t.qc = 'belum'; }
  if (t.photo) t.status = t.qc === 'lulus' ? 'aktif' : 'foto-belum-qc';
  t.history = [...(t.history || []), { at: now().toISOString(), by: actor, changes, version: t.version }].slice(-20);
  return { ok: true, products: list, product: p, changes };
}

// Statistik dari antrean event. Data UJI selalu ditandai simulasi.
export function summarizeEvents(events) {
  const byType = {}; const byProduct = {}; let simulated = 0;
  for (const e of events) {
    byType[e.type] = (byType[e.type] || 0) + 1;
    if (e.product_id) byProduct[e.product_id] = (byProduct[e.product_id] || 0) + 1;
    if (e.data_kind !== 'aktual') simulated++;
  }
  const created = byType.mockup_created || 0, downloaded = byType.mockup_downloaded || 0;
  return { total: events.length, simulated, byType, byProduct, downloadRate: created ? downloaded / created : null };
}
