// Validasi unggahan artwork: tipe ditentukan dari isi file (magic bytes), bukan nama atau MIME dari browser.
// SVG, HTML, PDF, executable dan format lain ditolak karena bisa membawa script.
const SIGNATURES = [
  { type: 'image/png', test: b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a },
  { type: 'image/jpeg', test: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: 'image/webp', test: b => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 }
];

export function sniffImageType(bytes) {
  if (!bytes || bytes.length < 12) return null;
  const hit = SIGNATURES.find(s => s.test(bytes));
  return hit ? hit.type : null;
}

export function validateUpload({ bytes, size, name = '' }, { maxBytes, maxPixels } = {}, dims = null) {
  const errors = [];
  if (!Number.isFinite(size) || size <= 0) errors.push('File kosong.');
  if (maxBytes && size > maxBytes) errors.push(`Ukuran file melebihi ${Math.round(maxBytes / 1048576)} MB.`);
  const type = sniffImageType(bytes);
  if (!type) errors.push('Format tidak didukung. Gunakan PNG, JPG atau WebP.');
  if (/\.(svg|svgz|html?|js|exe|bat|cmd|sh|php|pdf)$/i.test(name)) errors.push('Jenis file ini tidak diizinkan.');
  if (dims) {
    if (!(dims.width > 0 && dims.height > 0)) errors.push('Gambar tidak dapat dibaca.');
    else if (maxPixels && dims.width * dims.height > maxPixels) errors.push('Resolusi gambar terlalu besar.');
  }
  return { ok: errors.length === 0, type, errors };
}
