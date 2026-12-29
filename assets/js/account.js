import { readSession, clearSession } from './studio/session.js';
import { listProjects, deleteProject, duplicateProject } from './studio/project-store.js';
const box = document.getElementById('projects');
const s = readSession();
if (!s) { box.innerHTML = '<p>Anda belum masuk. <a href="studio/index.html">Daftar akses Studio</a>.</p>'; }
else {
  const items = await listProjects(s.token).catch(() => []);
  if (!items.length) box.innerHTML = '<p>Belum ada mockup tersimpan.</p>';
  for (const p of items) {
    const card = document.createElement('article'); card.className = 'card';
    const img = document.createElement('img'); img.alt = ''; img.src = p.thumb || ''; img.loading = 'lazy';
    const h = document.createElement('h3'); h.textContent = p.title;
    const t = document.createElement('p'); t.className = 'hint'; t.textContent = new Date(p.updated_at).toLocaleString('id-ID');
    const a = document.createElement('a'); a.className = 'btn sm'; a.href = 'studio/editor.html#' + encodeURIComponent(p.id); a.textContent = 'Buka';
    const dup = document.createElement('button'); dup.type = 'button'; dup.className = 'btn sm ghost'; dup.textContent = 'Duplikat';
    dup.onclick = async () => { await duplicateProject(s.token, p.id); location.reload(); };
    const del = document.createElement('button'); del.type = 'button'; del.className = 'btn sm ghost'; del.textContent = 'Hapus';
    del.onclick = async () => {
      if (del.dataset.confirm !== '1') { del.dataset.confirm = '1'; del.textContent = 'Yakin hapus?'; return; }
      await deleteProject(s.token, p.id); card.remove();
    };
    card.append(img, h, t, a, ' ', dup, ' ', del); box.append(card);
  }
}
document.querySelector('[data-logout]')?.addEventListener('click', () => { clearSession(); location.reload(); });
