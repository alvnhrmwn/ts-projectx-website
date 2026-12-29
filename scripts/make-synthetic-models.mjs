// Membuat model GLB SINTETIS untuk menguji alur 3D (GLB → UV → tekstur artwork) tanpa Blender.
// Ukuran dalam satuan relatif, BUKAN dimensi produk TS. Model master resmi dibuat di Blender dari aset Owner
// dan menggantikan file ini dengan nama mesh yang sama: "body" (badan produk) dan "print" (area cetak ber-UV 0..1).
// Jalankan: node scripts/make-synthetic-models.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from '../vendor/three/three.module.min.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Semua geometri dijadikan non-indexed agar penulis GLB sederhana dan konsisten.
function prim(geometry, material) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.computeVertexNormals();
  return { position: g.getAttribute('position').array, normal: g.getAttribute('normal').array, uv: g.getAttribute('uv').array, material };
}

// Area cetak memakai UV 0..1 penuh supaya peta tekstur artwork sederhana: (0,0) kiri bawah, (1,1) kanan atas.
function remapUV(geometry, fn) {
  const pos = geometry.getAttribute('position'); const uv = geometry.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) { const [u, v] = fn(pos.getX(i), pos.getY(i), pos.getZ(i), uv.getX(i), uv.getY(i)); uv.setXY(i, u, v); }
  uv.needsUpdate = true; return geometry;
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}

// Kartu/plat tipis: badan ekstrusi + bidang cetak depan dan belakang sedikit di atas permukaan.
function flatPlate({ w, h, r, depth, inset }) {
  const body = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), { depth, bevelEnabled: false, curveSegments: 10 });
  body.translate(0, 0, -depth / 2);
  const pw = w - inset * 2, ph = h - inset * 2;
  const front = new THREE.PlaneGeometry(pw, ph); front.translate(0, 0, depth / 2 + 0.0015);
  const back = new THREE.PlaneGeometry(pw, ph); back.rotateY(Math.PI); back.translate(0, 0, -depth / 2 - 0.0015);
  return [prim(body, 'body'), prim(front, 'print'), prim(back, 'print_back')];
}

function pin() {
  const body = new THREE.CylinderGeometry(0.5, 0.5, 0.06, 64); body.rotateX(Math.PI / 2);
  const face = new THREE.CircleGeometry(0.47, 64); face.translate(0, 0, 0.0315);
  remapUV(face, (x, y) => [x / 0.94 + 0.5, y / 0.94 + 0.5]);
  return [prim(body, 'body'), prim(face, 'print')];
}

function cylinderProduct({ radius, height, printFrom, printTo, handle }) {
  const parts = [];
  const body = new THREE.CylinderGeometry(radius, radius, height, 72, 1, false);
  parts.push(prim(body, 'body'));
  // Pita area cetak membungkus 0..1 di sekeliling, sedikit di luar badan.
  const band = new THREE.CylinderGeometry(radius + 0.002, radius + 0.002, height * (printTo - printFrom), 72, 1, true);
  band.translate(0, height * ((printFrom + printTo) / 2 - 0.5), 0);
  parts.push(prim(band, 'print'));
  if (handle) {
    const torus = new THREE.TorusGeometry(handle.r, handle.tube, 16, 40, Math.PI);
    torus.rotateZ(-Math.PI / 2); torus.translate(radius, 0, 0);
    parts.push(prim(torus, 'body'));
  }
  return parts;
}

const MATERIALS = {
  body: { name: 'body', pbrMetallicRoughness: { baseColorFactor: [0.965, 0.957, 0.914, 1], metallicFactor: 0, roughnessFactor: 0.6 } },
  print: { name: 'print', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.55 } },
  print_back: { name: 'print_back', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.55 } }
};

function writeGLB(parts, file) {
  const matNames = [...new Set(parts.map(p => p.material))];
  const chunks = []; const bufferViews = []; const accessors = []; let offset = 0;
  const add = (arr, type, target) => {
    const bytes = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    const pad = (4 - (bytes.length % 4)) % 4;
    chunks.push(bytes, Buffer.alloc(pad));
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
    offset += bytes.length + pad;
    const count = arr.length / (type === 'VEC3' ? 3 : 2);
    const acc = { bufferView: bufferViews.length - 1, componentType: 5126, count, type };
    if (type === 'VEC3') {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < arr.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], arr[i + k]); max[k] = Math.max(max[k], arr[i + k]); }
      acc.min = min; acc.max = max;
    }
    accessors.push(acc); return accessors.length - 1;
  };
  const meshes = []; const nodes = [];
  for (const name of matNames) {
    const primitives = parts.filter(p => p.material === name).map(p => ({
      attributes: { POSITION: add(new Float32Array(p.position), 'VEC3', 34962), NORMAL: add(new Float32Array(p.normal), 'VEC3', 34962), TEXCOORD_0: add(new Float32Array(p.uv), 'VEC2', 34962) },
      material: matNames.indexOf(name)
    }));
    meshes.push({ name, primitives }); nodes.push({ name, mesh: meshes.length - 1 });
  }
  const bin = Buffer.concat(chunks);
  const json = {
    asset: { version: '2.0', generator: 'TS-05 synthetic model script (bukan model resmi)' },
    scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes,
    materials: matNames.map(n => MATERIALS[n]), accessors, bufferViews, buffers: [{ byteLength: bin.length }]
  };
  let jsonBuf = Buffer.from(JSON.stringify(json)); jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc((4 - jsonBuf.length % 4) % 4, 0x20)]);
  const header = Buffer.alloc(12); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + bin.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(jsonBuf.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  const out = Buffer.concat([header, jh, jsonBuf, bh, bin]);
  mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, out);
  return out.length;
}

const MODELS = {
  'id-card': flatPlate({ w: 0.62, h: 0.9, r: 0.04, depth: 0.012, inset: 0.035 }),
  'keychain-akrilik': flatPlate({ w: 0.66, h: 0.84, r: 0.09, depth: 0.05, inset: 0.04 }),
  pin: pin(),
  mug: cylinderProduct({ radius: 0.4, height: 0.95, printFrom: 0.12, printTo: 0.88, handle: { r: 0.25, tube: 0.05 } }),
  tumbler: cylinderProduct({ radius: 0.32, height: 1.2, printFrom: 0.15, printTo: 0.85 })
};

for (const [slug, parts] of Object.entries(MODELS)) {
  const size = writeGLB(parts, join(root, 'models', `${slug}-uji.glb`));
  console.log(slug, size, 'bytes');
}
