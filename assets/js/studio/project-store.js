// Penyimpanan proyek di perangkat konsumen (IndexedDB). Proyek dipisah per sesi (owner = hash token),
// jadi sesi lain di perangkat yang sama tidak melihat proyek ini. Artwork tidak diunggah ke server.
const DB = 'ts05-studio', STORE = 'projects';
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('owner', 'owner'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function ownerKey(token) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ts05:' + token));
  return [...new Uint8Array(d)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
const tx = (db, mode, fn) => new Promise((res, rej) => { const t = db.transaction(STORE, mode); const out = fn(t.objectStore(STORE)); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); });
export async function saveProject(token, project) {
  const db = await open(); const owner = await ownerKey(token);
  const rec = { ...project, owner, updated_at: Date.now() };
  await tx(db, 'readwrite', s => s.put(rec)); return rec;
}
export async function loadProject(token, id) {
  const db = await open(); const owner = await ownerKey(token);
  const rec = await tx(db, 'readonly', s => s.get(id));
  return rec && rec.owner === owner ? rec : null;
}
export async function listProjects(token) {
  const db = await open(); const owner = await ownerKey(token);
  const all = await tx(db, 'readonly', s => s.index('owner').getAll(owner));
  return (all || []).sort((a, b) => b.updated_at - a.updated_at).map(({ id, title, thumb, updated_at, product }) => ({ id, title, thumb, updated_at, product }));
}
export async function deleteProject(token, id) {
  const rec = await loadProject(token, id);
  if (!rec) return false;
  const db = await open();
  await tx(db, 'readwrite', s => s.delete(id)); return true;
}
export async function duplicateProject(token, id) {
  const rec = await loadProject(token, id);
  if (!rec) return null;
  const copyId = crypto.randomUUID();
  return saveProject(token, { ...rec, id: copyId, title: rec.title + ' (salinan)', state: { ...rec.state, id: copyId } });
}
