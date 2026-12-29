import test from 'node:test';
import assert from 'node:assert/strict';
import { createHistory } from '../assets/js/studio/history.js';
import { sniffImageType, validateUpload } from '../assets/js/studio/validate.js';
import { watermarkLayout } from '../assets/js/studio/watermark.js';
import { makeEvent, createEventQueue, EVENT_TYPES } from '../assets/js/studio/events.js';

test('undo/redo mengikuti urutan dan membuang redo setelah perubahan baru', () => {
  const h = createHistory(3);
  h.init('a'); h.push('b'); h.push('c');
  assert.equal(h.undo(), 'b'); assert.equal(h.undo(), 'a'); assert.equal(h.undo(), null);
  assert.equal(h.redo(), 'b'); h.push('x');
  assert.equal(h.canRedo, false); assert.equal(h.current, 'x');
});

test('riwayat dibatasi agar memori tidak membengkak', () => {
  const h = createHistory(3); h.init(0);
  for (let i = 1; i <= 10; i++) h.push(i);
  assert.equal(h.size, 3);
});

test('tipe file ditentukan dari isi, SVG dan file disamarkan ditolak', () => {
  const png = new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0,0,0,0]);
  const jpg = new Uint8Array([0xff,0xd8,0xff,0xe0,0,0,0,0,0,0,0,0]);
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const exeAsPng = new Uint8Array([0x4d,0x5a,0x90,0,0,0,0,0,0,0,0,0]);
  assert.equal(sniffImageType(png), 'image/png');
  assert.equal(sniffImageType(jpg), 'image/jpeg');
  assert.equal(sniffImageType(svg), null);
  assert.equal(validateUpload({ bytes: exeAsPng, size: 12, name: 'logo.png' }).ok, false);
  assert.equal(validateUpload({ bytes: svg, size: svg.length, name: 'logo.svg' }).ok, false);
  assert.equal(validateUpload({ bytes: png, size: 12, name: 'logo.png' }, { maxBytes: 100 }).ok, true);
  assert.equal(validateUpload({ bytes: png, size: 200, name: 'logo.png' }, { maxBytes: 100 }).ok, false);
  assert.equal(validateUpload({ bytes: png, size: 12 }, { maxPixels: 100 }, { width: 20, height: 20 }).ok, false);
});

test('watermark menutupi seluruh kanvas di semua ukuran tanpa menutupnya penuh', () => {
  for (const [w, h] of [[400, 400], [1080, 1350], [3000, 1200]]) {
    const l = watermarkLayout(w, h);
    assert.ok(l.tiles.length > 4);
    assert.ok(l.opacity > 0.1 && l.opacity < 0.3);
    const xs = l.tiles.map(t => t.x), ys = l.tiles.map(t => t.y);
    assert.ok(Math.min(...xs) <= 0 && Math.max(...xs) >= w);
    assert.ok(Math.min(...ys) <= 0 && Math.max(...ys) >= h);
  }
  assert.throws(() => watermarkLayout(0, 10));
});

test('event idempoten, bertanda simulasi di UJI, dan tidak membawa data pribadi', () => {
  let n = 0;
  const e = makeEvent('mockup_downloaded', { product_id: 'lanyard', template_version: 'uji-0.1', whatsapp: '62812', full_name: 'X', artwork: 'data:' }, { uuid: () => 'id-' + (++n) });
  assert.equal(e.data_kind, 'simulasi');
  assert.equal(e.product_id, 'lanyard');
  assert.deepEqual(Object.keys(e.props).sort(), ['product_id', 'template_version']);
  assert.throws(() => makeEvent('unknown'));
  const mem = new Map();
  const store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const q = createEventQueue(store);
  assert.equal(q.add(e), true); assert.equal(q.add(e), false);
  q.ack([e.event_id]); assert.equal(q.all().length, 0);
  assert.ok(EVENT_TYPES.includes('quote_requested'));
});
