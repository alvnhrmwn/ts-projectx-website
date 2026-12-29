// Validasi formulir registrasi Mockup Studio (brief TS-05 §6–7). Murni, tanpa DOM.
// Hanya data yang perlu untuk layanan; tidak ada NIK atau data sensitif.
export const CONSUMER_TYPES = Object.freeze({
  personal: ['Mahasiswa', 'Pelajar', 'Masyarakat umum', 'Pekerja', 'Wirausaha', 'Lainnya'],
  organisasi: ['Organisasi kampus', 'Kepanitiaan acara', 'Kelompok KKN', 'Komunitas', 'Organisasi sekolah', 'Lainnya'],
  bisnis: ['UMKM', 'Perusahaan', 'Sekolah', 'Perguruan tinggi', 'Instansi', 'Lainnya']
});
export const ACQUISITION_SOURCES = Object.freeze(['Instagram', 'TikTok', 'WhatsApp', 'Teman atau rekomendasi', 'Pencarian Google', 'Acara atau pameran', 'Pelanggan lama', 'Lainnya']);

export function normalizeIndonesianPhone(value) {
  const digits = String(value || '').replace(/[\s().-]/g, '').replace(/^\+/, '');
  if (!/^\d+$/.test(digits)) return null;
  let n = digits;
  if (n.startsWith('0')) n = '62' + n.slice(1);
  else if (n.startsWith('8')) n = '62' + n;
  if (!/^628\d{7,11}$/.test(n)) return null;
  return n;
}

const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max);

export function validateRegistration(input) {
  const errors = {};
  const group = input.group;
  const p = {
    full_name: text(input.full_name, 80),
    whatsapp: normalizeIndonesianPhone(input.whatsapp),
    city: text(input.city, 60),
    province: text(input.province, 60),
    group,
    consumer_type: text(input.consumer_type, 40),
    acquisition_source: text(input.acquisition_source, 40),
    email: text(input.email, 120) || null,
    consent_service: input.consent_service === true,
    consent_promo: input.consent_promo === true
  };
  if (p.full_name.length < 3) errors.full_name = 'Isi nama lengkap.';
  if (!p.whatsapp) errors.whatsapp = 'Nomor WhatsApp Indonesia tidak valid (contoh 0812xxxxxxx).';
  if (!p.city) errors.city = 'Isi kota atau kabupaten.';
  if (!p.province) errors.province = 'Isi provinsi.';
  if (!CONSUMER_TYPES[group]) errors.group = 'Pilih jenis konsumen.';
  else if (!CONSUMER_TYPES[group].includes(p.consumer_type)) errors.consumer_type = 'Pilih kategori.';
  if (!ACQUISITION_SOURCES.includes(p.acquisition_source)) errors.acquisition_source = 'Pilih dari mana Anda mengenal TS.';
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(p.email)) errors.email = 'Format email tidak valid.';
  if (!p.consent_service) errors.consent_service = 'Persetujuan penggunaan data untuk layanan wajib dicentang.';

  if (group === 'personal') {
    p.institution = text(input.institution, 100) || null;
  } else if (group === 'organisasi') {
    p.organization = {
      name: text(input.org_name, 100), type: p.consumer_type, parent_institution: text(input.org_parent, 100) || null,
      faculty: text(input.org_faculty, 100) || null, role: text(input.org_role, 60),
      event_name: text(input.event_name, 100) || null, event_date: /^\d{4}-\d{2}-\d{2}$/.test(input.event_date || '') ? input.event_date : null,
      estimated_quantity: Number.isInteger(Number(input.estimated_quantity)) && Number(input.estimated_quantity) > 0 ? Math.min(Number(input.estimated_quantity), 100000) : null
    };
    if (!p.organization.name) errors.org_name = 'Isi nama organisasi.';
    if (!p.organization.role) errors.org_role = 'Isi peran atau jabatan Anda.';
  } else if (group === 'bisnis') {
    p.organization = { name: text(input.org_name, 100), type: p.consumer_type, role: text(input.org_role, 60) };
    if (!p.organization.name) errors.org_name = 'Isi nama usaha atau institusi.';
    if (!p.organization.role) errors.org_role = 'Isi peran atau jabatan Anda.';
  }
  return { ok: Object.keys(errors).length === 0, errors, payload: p };
}

// Kode verifikasi tampilan: format TS-XXXXXX dengan alfabet tanpa huruf/angka yang mirip.
export const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_PATTERN = /\bTS-([23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6})\b/;

export function registrationMessage(code, firstName) {
  return `Halo TS PROJECTX, saya ${firstName} ingin mengaktifkan akses Mockup Studio. Kode registrasi: ${code}`;
}

export function whatsappLink(adminNumber, message) {
  if (!/^62\d{8,13}$/.test(adminNumber || '')) return null;
  return `https://wa.me/${adminNumber}?text=${encodeURIComponent(message)}`;
}
