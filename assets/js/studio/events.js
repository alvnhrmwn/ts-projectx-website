// Pencatatan aktivitas Mockup Studio untuk BI. Setiap event punya event_id unik (idempoten),
// timestamp, sumber, versi template dan Product ID. Tidak memuat artwork, nama atau nomor WhatsApp.
export const EVENT_TYPES = Object.freeze([
  'registration_started', 'registration_verified', 'product_viewed', 'mockup_created',
  'variant_selected', 'mockup_saved', 'mockup_downloaded', 'quote_requested'
]);
const FORBIDDEN_KEYS = /phone|whatsapp|nomor|name|nama|email|artwork|image|dataurl|text/i;

export function makeEvent(type, props = {}, { now = () => new Date(), uuid = () => crypto.randomUUID(), source = 'website', environment = 'uji' } = {}) {
  if (!EVENT_TYPES.includes(type)) throw new Error('Jenis event tidak dikenal: ' + type);
  const clean = {};
  for (const [k, v] of Object.entries(props)) {
    if (FORBIDDEN_KEYS.test(k)) continue;
    if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) clean[k] = typeof v === 'string' ? v.slice(0, 120) : v;
  }
  return {
    event_id: uuid(), type, occurred_at: now().toISOString(), source, environment,
    product_id: clean.product_id ?? null, template_version: clean.template_version ?? null,
    data_kind: environment === 'produksi' ? 'aktual' : 'simulasi',
    props: clean
  };
}

// Antrian lokal dengan deduplikasi event_id. storage: objek mirip localStorage.
export function createEventQueue(storage, key = 'ts05.events') {
  const read = () => { try { return JSON.parse(storage.getItem(key) || '[]'); } catch { return []; } };
  const write = list => storage.setItem(key, JSON.stringify(list.slice(-500)));
  return {
    add(event) { const list = read(); if (list.some(e => e.event_id === event.event_id)) return false; list.push(event); write(list); return true; },
    all: read,
    ack(ids) { const set = new Set(ids); write(read().filter(e => !set.has(e.event_id))); }
  };
}
