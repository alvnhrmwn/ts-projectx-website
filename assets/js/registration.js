import { CONFIG } from './config.js';
import { CONSUMER_TYPES, ACQUISITION_SOURCES, validateRegistration, registrationMessage, whatsappLink } from './registration-form.js';
import { syntheticAdapter, liveAdapter, readSession } from './studio/session.js';
import { makeEvent, createEventQueue } from './studio/events.js';

const form = document.getElementById('reg-form');
const closed = document.querySelector('[data-reg-closed]');
const verify = document.getElementById('reg-verify');
const queue = createEventQueue(localStorage);
const log = (t, p) => queue.add(makeEvent(t, p, { environment: CONFIG.environment }));

const mode = CONFIG.features.registration;
const adapter = mode === 'live' ? liveAdapter() : mode === 'sintetis' ? syntheticAdapter() : null;

if (readSession()) {
  verify.hidden = false;
  verify.innerHTML = '<h3>Akses aktif</h3><p>Nomor Anda sudah terverifikasi di perangkat ini.</p><a class="btn" href="editor.html">Buka editor</a> <a class="btn ghost" href="../akun.html">Riwayat mockup</a>';
} else if (!adapter) {
  closed.hidden = false;
} else {
  form.hidden = false;
}

const opt = (sel, list) => { sel.replaceChildren(new Option('Pilih…', ''), ...list.map(v => new Option(v, v))); };
opt(form.acquisition_source, ACQUISITION_SOURCES);
opt(form.consumer_type, []);
form.addEventListener('change', e => {
  if (e.target.name !== 'group') return;
  const g = e.target.value;
  opt(form.consumer_type, CONSUMER_TYPES[g] || []);
  document.querySelectorAll('[data-group]').forEach(el => { el.hidden = !el.dataset.group.split(' ').includes(g); });
});
let started = false;
form.addEventListener('input', () => { if (!started) { started = true; log('registration_started', {}); } }, { once: false });

form.addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(form);
  const input = Object.fromEntries(fd.entries());
  input.consent_service = form.consent_service.checked;
  input.consent_promo = form.consent_promo.checked;
  const { ok, errors, payload } = validateRegistration(input);
  form.querySelectorAll('[data-err]').forEach(el => { el.textContent = errors[el.dataset.err] || ''; });
  if (!ok) { form.querySelector('[data-err]:not(:empty)')?.previousElementSibling?.focus?.(); return; }
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true;
  try {
    const reg = await adapter.start(payload);
    form.hidden = true;
    showVerify(reg, payload);
  } catch (err) {
    btn.disabled = false;
    verify.hidden = false;
    verify.innerHTML = '';
    const p = document.createElement('p'); p.className = 'note';
    p.textContent = err.status === 429 ? 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' : 'Pendaftaran belum bisa diproses. Silakan coba lagi atau hubungi admin TS.';
    verify.append(p);
  }
});

function showVerify(reg, payload) {
  const first = payload.full_name.split(' ')[0];
  const message = registrationMessage(reg.code, first);
  const link = whatsappLink(CONFIG.whatsappAdmin, message);
  verify.hidden = false;
  verify.innerHTML = `<h3>Verifikasi lewat WhatsApp</h3>
<p>Kirim pesan berikut <strong>dari nomor yang Anda daftarkan</strong>. Kode berlaku 15 menit dan hanya bisa dipakai sekali.</p>
<p class="kpi" style="font-size:40px;color:var(--blue)" data-code></p>
<p data-wa></p><p class="hint" data-status aria-live="polite">Menunggu pesan Anda…</p>`;
  verify.querySelector('[data-code]').textContent = reg.code;
  const wa = verify.querySelector('[data-wa]');
  if (link) { const a = document.createElement('a'); a.className = 'btn teal'; a.href = link; a.rel = 'noopener'; a.textContent = 'Buka WhatsApp'; wa.append(a); }
  else wa.textContent = 'Nomor WhatsApp admin belum dikonfigurasi di lingkungan ini.';
  if (adapter.mode === 'sintetis') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost'; b.textContent = 'Simulasikan pesan WhatsApp masuk (UJI)';
    b.onclick = () => adapter.simulateInbound(reg.registration_id, payload.whatsapp, message);
    wa.append(' ', b);
  }
  const status = verify.querySelector('[data-status]');
  const started = Date.now();
  const tick = async () => {
    let r;
    try { r = await adapter.poll(reg.registration_id); } catch { r = { status: 'unavailable' }; }
    if (r.status === 'verified') {
      log('registration_verified', {});
      status.textContent = 'Terverifikasi. Membuka editor…';
      setTimeout(() => { location.href = 'editor.html'; }, 800);
      return;
    }
    const messages = {
      expired: 'Kode sudah kedaluwarsa. Muat ulang halaman untuk membuat kode baru.',
      blocked: 'Verifikasi dihentikan sementara. Admin TS akan membantu lewat WhatsApp.',
      unavailable: 'Layanan verifikasi sedang tidak tersedia. Akses belum dibuka. Silakan hubungi admin TS.'
    };
    if (messages[r.status]) { status.textContent = messages[r.status]; return; }
    if (Date.now() - started > 16 * 60000) { status.textContent = messages.expired; return; }
    setTimeout(tick, 3000);
  };
  tick();
}
