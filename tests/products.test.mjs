import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url)));

test('semua produk wajib brief ada, tanpa spesifikasi karangan', () => {
  const required = ['Vest American Drill','Vest Ripstop','Lanyard','ID Card','Keychain akrilik','Keychain carabiner','Pin','Pin akrilik','Kaos','Jersey','Totebag','String Bag','Mug','Tumbler','Notebook','Plakat akrilik','Slayer satin','Kipas Uchiwa','Sticker custom','Sticker Pack A5','Sticker Pack A6','Banner 280 gsm','Banner 330 gsm','Banner 440 gsm'];
  const names = data.products.map(p => p.name);
  for (const n of required) assert.ok(names.includes(n), n);
  for (const p of data.products) {
    assert.equal(p.dimensions, null, p.slug + ' dimensi harus dari Owner');
    assert.equal(p.colors, null, p.slug + ' warna harus dari Owner');
    assert.notEqual(p.template.qc, 'lulus', p.slug + ' belum ada QC');
    assert.ok(['butuh-aset', 'sintetis-uji'].includes(p.template.status));
  }
  assert.equal(new Set(data.products.map(p => p.slug)).size, data.products.length);
});
