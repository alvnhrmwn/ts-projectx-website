import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../data/models.json', import.meta.url)));

function readGLB(path) {
  const b = readFileSync(new URL('../' + path, import.meta.url));
  assert.equal(b.readUInt32LE(0), 0x46546c67, 'magic glTF');
  assert.equal(b.readUInt32LE(4), 2, 'versi 2');
  const jsonLen = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString());
  const binStart = 20 + jsonLen + 8;
  const bin = b.subarray(binStart);
  const floats = acc => { const a = json.accessors[acc]; const v = json.bufferViews[a.bufferView]; return new Float32Array(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + v.byteLength)); };
  return { json, floats, size: b.length };
}

test('setiap model GLB punya mesh body dan print dengan UV area cetak 0..1', () => {
  assert.ok(manifest.models.length >= 5);
  for (const m of manifest.models) {
    const { json, floats, size } = readGLB(m.file);
    assert.ok(size < 400 * 1024, m.slug + ' terlalu besar untuk mobile');
    const names = json.meshes.map(x => x.name);
    assert.ok(names.includes('body') && names.includes(m.printMesh), m.slug);
    for (const p of json.meshes.find(x => x.name === m.printMesh).primitives) {
      const uv = floats(p.attributes.TEXCOORD_0);
      for (const u of uv) assert.ok(u >= -1e-4 && u <= 1 + 1e-4, `${m.slug} UV di luar 0..1: ${u}`);
    }
    assert.equal(m.status, 'sintetis-uji');
    assert.equal(m.dimensions, null);
  }
});
