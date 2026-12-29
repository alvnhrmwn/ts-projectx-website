import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SYNTHETIC_TEMPLATES, templateFor, insidePrintArea, STAGE_SIZE } from '../assets/js/studio/templates.js';

const { products } = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url)));

test('area cetak berada di dalam badan produk dan kanvas', () => {
  for (const [name, t] of Object.entries(SYNTHETIC_TEMPLATES)) {
    const a = t.printArea, b = t.body;
    if (a.kind === 'circle') assert.ok(Math.hypot(a.x - b.x, a.y - b.y) + a.r <= b.r, name);
    else {
      assert.ok(a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h, name);
      assert.ok(a.x + a.w <= STAGE_SIZE && a.y + a.h <= STAGE_SIZE, name);
    }
    assert.ok(t.views.includes('depan'), name);
  }
});

test('hanya produk bertanda sintetis-uji yang bisa dibuka editor', () => {
  for (const p of products) assert.equal(Boolean(templateFor(p)), p.template.status === 'sintetis-uji', p.slug);
});

test('deteksi di luar area cetak', () => {
  assert.equal(insidePrintArea({ kind: 'circle', x: 0, y: 0, r: 10 }, 5, 5), true);
  assert.equal(insidePrintArea({ kind: 'circle', x: 0, y: 0, r: 10 }, 9, 9), false);
  assert.equal(insidePrintArea({ kind: 'rect', x: 0, y: 0, w: 10, h: 10 }, 11, 2), false);
});
