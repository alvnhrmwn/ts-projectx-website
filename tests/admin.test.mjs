import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyTemplateEdit, validatePrintArea, summarizeEvents, QC_ITEMS } from '../assets/js/admin/admin-model.js';
import { templateFor } from '../assets/js/studio/templates.js';

const { products } = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url)));

test('area cetak baru disimpan, versi naik, dan dipakai editor', () => {
  const r = applyTemplateEdit(products, 'id-card', { printArea: { kind: 'rect', x: 300, y: 260, w: 400, h: 600 } });
  assert.equal(r.ok, true, r.error);
  assert.equal(r.product.template.version, 'uji-0.2');
  assert.deepEqual(templateFor(r.product).printArea, { kind: 'rect', x: 300, y: 260, w: 400, h: 600 });
  assert.equal(products.find(p => p.slug === 'id-card').template.version, 'uji-0.1', 'data asli tidak berubah');
  assert.equal(r.product.template.history.at(-1).changes[0], 'area cetak');
});

test('area cetak di luar badan produk ditolak', () => {
  assert.match(validatePrintArea('card', { kind: 'rect', x: 10, y: 10, w: 900, h: 900 }), /keluar/);
  assert.equal(applyTemplateEdit(products, 'id-card', { printArea: { kind: 'rect', x: 0, y: 0, w: 5, h: 5 } }).ok, false);
});

test('template sintetis tidak bisa lulus QC dan QC wajib lengkap', () => {
  assert.equal(applyTemplateEdit(products, 'pin', { qc: { checks: QC_ITEMS.slice(0, 2), approved: true } }).ok, false);
  assert.match(applyTemplateEdit(products, 'pin', { qc: { checks: QC_ITEMS, approved: true } }).error, /sintetis/);
  assert.equal(applyTemplateEdit(products, 'pin', { qc: { checks: QC_ITEMS, approved: false } }).product.template.qc, 'siap-ditinjau');
});

test('warna dan dimensi hanya diterima dalam format yang jelas', () => {
  assert.equal(applyTemplateEdit(products, 'mug', { colors: [{ name: 'Putih', hex: 'white' }] }).ok, false);
  assert.equal(applyTemplateEdit(products, 'mug', { colors: [{ name: 'Putih', hex: '#FFFFFF' }] }).ok, true);
  assert.equal(applyTemplateEdit(products, 'mug', { dimensions: { width: -1, height: 2, unit: 'cm' } }).ok, false);
});

test('template nonaktif tidak bisa dibuka di editor', () => {
  const r = applyTemplateEdit(products, 'lanyard', { active: false });
  assert.equal(templateFor(r.product), null);
});

test('ringkasan statistik menandai data simulasi', () => {
  const s = summarizeEvents([{ type: 'mockup_created', product_id: 'pin', data_kind: 'simulasi' }, { type: 'mockup_downloaded', product_id: 'pin', data_kind: 'simulasi' }]);
  assert.equal(s.simulated, 2); assert.equal(s.downloadRate, 1); assert.equal(s.byProduct.pin, 2);
});

test('foto master membuat template foto yang bisa dibuka editor dan baru aktif setelah QC', () => {
  const r = applyTemplateEdit(products, 'vest-american-drill', { photo: { depan: 'templates/vest-american-drill-depan.png' }, printArea: { kind: 'rect', x: 380, y: 300, w: 240, h: 200 } });
  assert.equal(r.ok, true, r.error);
  assert.equal(r.product.template.status, 'foto-belum-qc');
  const t = templateFor(r.product);
  assert.deepEqual(t.views, ['depan']); assert.ok(t.photo);
  const qc = applyTemplateEdit(r.products, 'vest-american-drill', { qc: { checks: QC_ITEMS, approved: true } });
  assert.equal(qc.ok, true, qc.error);
  assert.equal(qc.product.template.status, 'aktif');
  assert.equal(applyTemplateEdit(products, 'kaos', { photo: { depan: '../etc/x.png' }, printArea: { kind: 'rect', x: 1, y: 1, w: 30, h: 30 } }).ok, false);
});
