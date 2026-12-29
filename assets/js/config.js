// Konfigurasi publik website. Tidak boleh berisi token, secret, atau nomor pelanggan.
// Semua fitur baru mati secara default sampai Owner menyetujui aktivasi (feature flag).
export const CONFIG = Object.freeze({
  // 'uji' menampilkan banner UJI dan memakai adaptor sintetis. 'produksi' hanya setelah persetujuan Owner.
  environment: 'uji',
  features: Object.freeze({
    // off: halaman Studio tampil, pendaftaran ditutup. sintetis: alur lengkap dengan data tiruan di browser.
    // live: memanggil API verifikasi TS-02 (butuh endpoint gateway yang sudah disetujui).
    registration: 'sintetis',
    editor2d: true,
    editor3d: false,
    eventUpload: false
  }),
  // Endpoint gateway TS-02 untuk registrasi Mockup Studio. Diisi saat aktivasi; kosong = tidak memanggil server.
  apiBase: '',
  // Nomor WhatsApp admin resmi TS (format 62...). Menunggu konfirmasi Owner; jangan diisi dengan tebakan.
  whatsappAdmin: '',
  instagram: 'https://www.instagram.com/ts_projectx/',
  email: 'ts.projectx@zohomail.com',
  watermarkText: 'TS PROJECTX · PREVIEW',
  maxUploadBytes: 10 * 1024 * 1024,
  maxUploadPixels: 6000 * 6000
});
