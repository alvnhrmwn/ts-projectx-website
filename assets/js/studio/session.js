// Sesi akses Studio dan adaptor registrasi. 'sintetis' berjalan sepenuhnya di browser untuk UJI;
// 'live' memanggil endpoint TS-02. Token sesi tidak pernah dibuat di browser untuk mode live.
import { CONFIG } from '../config.js';
import { CODE_ALPHABET } from '../registration-form.js';

const KEY = 'ts05.session';
const DAY = 86400000;

export function readSession(storage = localStorage, now = Date.now()) {
  try {
    const s = JSON.parse(storage.getItem(KEY) || 'null');
    if (!s || typeof s.token !== 'string' || !(s.expires_at > now)) return null;
    if (CONFIG.environment === 'produksi' && s.synthetic) return null; // sesi sintetis tidak berlaku di produksi
    return s;
  } catch { return null; }
}
export function writeSession(s, storage = localStorage) { storage.setItem(KEY, JSON.stringify(s)); }
export function clearSession(storage = localStorage) { storage.removeItem(KEY); }

export function generateCode(rand = n => crypto.getRandomValues(new Uint8Array(n))) {
  // Rejection sampling agar distribusi huruf merata.
  const out = [];
  while (out.length < 6) {
    for (const b of rand(12)) { if (b < 248 && out.length < 6) out.push(CODE_ALPHABET[b % CODE_ALPHABET.length]); }
  }
  return 'TS-' + out.join('');
}

export function syntheticAdapter({ storage = localStorage, now = () => Date.now() } = {}) {
  const pending = new Map();
  return {
    mode: 'sintetis',
    async start(payload) {
      const id = crypto.randomUUID();
      const code = generateCode();
      pending.set(id, { code, phone: payload.whatsapp, expires_at: now() + 15 * 60000, used: false });
      return { registration_id: id, code, expires_at: new Date(now() + 15 * 60000).toISOString() };
    },
    // Meniru pesan WhatsApp masuk dari nomor yang didaftarkan (hanya UJI).
    async simulateInbound(id, fromPhone, text) {
      const r = pending.get(id);
      if (!r) return { status: 'unknown' };
      if (r.used) return { status: 'used' };
      if (now() > r.expires_at) return { status: 'expired' };
      if (fromPhone !== r.phone) return { status: 'phone_mismatch' };
      if (!text.includes(r.code)) return { status: 'code_mismatch' };
      r.used = true; r.verified = true;
      return { status: 'verified' };
    },
    async poll(id) {
      const r = pending.get(id);
      if (!r) return { status: 'unknown' };
      if (r.verified) {
        const s = { token: 'sintetis-' + crypto.randomUUID(), expires_at: now() + 30 * DAY, synthetic: true, phone_tail: r.phone.slice(-4) };
        writeSession(s, storage);
        return { status: 'verified' };
      }
      return { status: now() > r.expires_at ? 'expired' : 'pending' };
    }
  };
}

export function liveAdapter(base = CONFIG.apiBase, storage = localStorage) {
  if (!/^https:\/\//.test(base)) return null;
  const tokens = new Map();
  return {
    mode: 'live',
    async start(payload) {
      const res = await fetch(base + '/api/public/mockup/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), credentials: 'omit' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(body.message || 'Pendaftaran gagal'), { status: res.status, code: body.error });
      tokens.set(body.registration_id, body.poll_token);
      return body;
    },
    async poll(id) {
      const res = await fetch(base + '/api/public/mockup/registrations/' + encodeURIComponent(id), { headers: { 'X-Poll-Token': tokens.get(id) || '' }, credentials: 'omit' });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.status === 'verified' && body.session_token) {
        writeSession({ token: body.session_token, expires_at: Date.parse(body.session_expires_at), synthetic: false, phone_tail: body.phone_tail });
      }
      return { status: body.status || (res.ok ? 'pending' : 'unavailable') };
    }
  };
}
