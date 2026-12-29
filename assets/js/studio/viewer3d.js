// Pratinjau 3D Mockup Studio: model GLB + tekstur artwork pada mesh area cetak (UV 0..1).
// Semua rendering di browser (WebGL, Three.js). Tidak ada API berbayar. Fallback 2D bila WebGL tidak tersedia.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { GLTFLoader } from '../../../vendor/three/GLTFLoader.js';
import { OrbitControls } from '../../../vendor/three/OrbitControls.js';

export { webglAvailable } from './viewer3d-support.js';

export const VIEW_PRESETS = {
  depan: [0, 0.15, 2.4],
  belakang: [0, 0.15, -2.4],
  samping: [2.4, 0.15, 0],
  miring: [1.6, 1.0, 1.7]
};

const MAX_TEXTURE = 2048;

export function createViewer(container, { onError } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ECE9DA');
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
  camera.position.set(...VIEW_PRESETS.depan);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b6a8, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(2, 3, 2.5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.5); rim.position.set(-2, 1, -2); scene.add(rim);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.minDistance = 1.1; controls.maxDistance = 5; controls.enablePan = false;

  const loader = new GLTFLoader();
  let model = null; let bodyMats = []; let printMats = {}; let textures = []; let raf = 0; let disposed = false;

  function resize() {
    const w = container.clientWidth || 600; const h = Math.round(w * 0.9);
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = 'auto';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  const loop = () => { if (disposed) return; controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
  loop();

  function clearModel() {
    if (!model) return;
    scene.remove(model);
    model.traverse(o => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); } });
    textures.forEach(t => t.dispose()); textures = [];
    model = null; bodyMats = []; printMats = {};
  }

  async function load(url, { wrap = false } = {}) {
    clearModel();
    const gltf = await loader.loadAsync(url);
    model = gltf.scene;
    model.traverse(o => {
      if (!o.isMesh) return;
      const name = o.material?.name || '';
      if (name.startsWith('print')) { o.material = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, transparent: false }); printMats[name] = o.material; }
      else { o.material = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, color: '#F6F4E9' }); bodyMats.push(o.material); }
    });
    // Pusatkan model, dan untuk produk silinder putar agar tengah area cetak (u = 0.5) menghadap kamera.
    const box = new THREE.Box3().setFromObject(model); const c = box.getCenter(new THREE.Vector3());
    model.position.sub(c);
    if (wrap) model.rotation.y = Math.PI;
    scene.add(model);
    setView('depan');
  }

  function setColor(hex) { bodyMats.forEach(m => m.color.set(hex)); }

  function setArtwork(meshName, canvas) {
    const mat = printMats[meshName]; if (!mat || !canvas) return;
    let src = canvas;
    if (canvas.width > MAX_TEXTURE || canvas.height > MAX_TEXTURE) {
      const s = MAX_TEXTURE / Math.max(canvas.width, canvas.height);
      src = document.createElement('canvas'); src.width = Math.round(canvas.width * s); src.height = Math.round(canvas.height * s);
      src.getContext('2d').drawImage(canvas, 0, 0, src.width, src.height);
    }
    const tex = new THREE.CanvasTexture(src);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    mat.map?.dispose(); mat.map = tex; mat.color.set('#ffffff'); mat.needsUpdate = true; textures.push(tex);
  }

  function setView(name) {
    const p = VIEW_PRESETS[name] || VIEW_PRESETS.depan;
    camera.position.set(...p); controls.target.set(0, 0, 0); controls.update();
  }

  function zoom(factor) {
    const d = camera.position.length() * factor;
    camera.position.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, d)));
  }

  // Render resolusi tinggi untuk ekspor, lalu kembalikan ukuran semula.
  function snapshot(size = 2048) {
    const prev = renderer.getSize(new THREE.Vector2()); const ratio = renderer.getPixelRatio();
    renderer.setPixelRatio(1); renderer.setSize(size, Math.round(size * 0.9), false);
    camera.aspect = 1 / 0.9; camera.updateProjectionMatrix(); renderer.render(scene, camera);
    const out = document.createElement('canvas'); out.width = renderer.domElement.width; out.height = renderer.domElement.height;
    out.getContext('2d').drawImage(renderer.domElement, 0, 0);
    renderer.setPixelRatio(ratio); renderer.setSize(prev.x, prev.y, false); camera.aspect = prev.x / prev.y; camera.updateProjectionMatrix();
    return out;
  }

  function dispose() {
    disposed = true; cancelAnimationFrame(raf); ro.disconnect(); clearModel(); controls.dispose(); renderer.dispose(); renderer.domElement.remove();
  }

  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); onError?.('context_lost'); });
  return { load, setColor, setArtwork, setView, zoom, snapshot, dispose, hasMesh: n => Boolean(printMats[n]) };
}
