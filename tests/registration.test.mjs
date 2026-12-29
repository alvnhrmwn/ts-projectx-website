import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeIndonesianPhone, validateRegistration, CODE_PATTERN, registrationMessage, whatsappLink } from '../assets/js/registration-form.js';

const base = { full_name: 'Uji Sintetis', whatsapp: '0812 3456 7890', city: 'Kab. Magelang', province: 'Jawa Tengah', group: 'personal', consumer_type: 'Mahasiswa', acquisition_source: 'Instagram', consent_service: true };

test('nomor Indonesia dinormalisasi ke 62', () => {
  assert.equal(normalizeIndonesianPhone('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone('81234567890'), '6281234567890');
  assert.equal(normalizeIndonesianPhone('021123456'), null);
  assert.equal(normalizeIndonesianPhone('abc'), null);
});

test('registrasi personal valid tanpa data berlebih', () => {
  const r = validateRegistration(base);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.equal(r.payload.whatsapp, '6281234567890');
  assert.equal(r.payload.consent_promo, false);
  assert.equal('nik' in r.payload, false);
});

test('persetujuan layanan wajib, promosi terpisah dan opsional', () => {
  assert.equal(validateRegistration({ ...base, consent_service: false }).errors.consent_service !== undefined, true);
  assert.equal(validateRegistration({ ...base, consent_promo: true }).payload.consent_promo, true);
});

test('organisasi wajib nama dan peran, jumlah dibatasi bilangan bulat positif', () => {
  const r = validateRegistration({ ...base, group: 'organisasi', consumer_type: 'Kelompok KKN', org_name: '', org_role: '' });
  assert.ok(r.errors.org_name && r.errors.org_role);
  const ok = validateRegistration({ ...base, group: 'organisasi', consumer_type: 'Kelompok KKN', org_name: 'KKN Uji 01', org_role: 'Ketua', estimated_quantity: '-5' });
  assert.equal(ok.ok, true); assert.equal(ok.payload.organization.estimated_quantity, null);
});

test('input dibersihkan dari tag dan karakter kontrol', () => {
  const r = validateRegistration({ ...base, full_name: '<script>Budi</script>' });
  assert.equal(r.payload.full_name.includes('<'), false);
});

test('pesan registrasi memuat kode yang bisa dicocokkan deterministik', () => {
  const msg = registrationMessage('TS-7K3M9Q', 'Uji');
  assert.equal(msg.match(CODE_PATTERN)[0], 'TS-7K3M9Q');
  assert.equal(whatsappLink('', msg), null);
  assert.match(whatsappLink('6281200000000', msg), /^https:\/\/wa\.me\/6281200000000\?text=/);
});
