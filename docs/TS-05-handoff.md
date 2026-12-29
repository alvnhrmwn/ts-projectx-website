# TS-05 Website & Mockup Studio — paket serah terima untuk push

Disiapkan 29 Des 2026 karena push dari sesi Claude ditolak (403 di tautan GitHub claude.ai), walaupun akses App dan sambungan GitHub sudah dibuka Owner. Tidak memuat token, secret, nomor pelanggan atau data pribadi (sudah dipindai: tidak ada pola kunci API, token GitHub, JWT atau private key).

## Repository dan basis
- Repo existing: `alvnhrmwn/ts-projectx-website`, branch dasar `main`.
- Commit dasar: `cfaa8ef` ("Describe actual WhatsApp gateway data processing", 30 Nov 2026).
- Branch baru: `ts05/mockup-studio-foundation`. Jangan merge; buat sebagai **draft PR**.

## Commit (urut)
1. `bdc1705` fondasi website, registrasi dan editor 2D Mockup Studio (UJI, sintetis)
2. `dde6410` editor 3D (Three.js, GLB, UV), admin template, struktur data konsumen
3. `a85b1eb` uji browser e2e (desktop dan ponsel), minta penawaran, checklist aset
4. dokumen serah terima ini dan perbaikan akhir baris CSV
5. template foto master, kelola riwayat mockup (23 tes)

## Cara push (pilih satu)
**A. Dari bundle (riwayat commit utuh):**
```
git clone https://github.com/alvnhrmwn/ts-projectx-website
cd ts-projectx-website
git fetch /path/ke/ts05-website.bundle ts05/mockup-studio-foundation:ts05/mockup-studio-foundation
git push -u origin ts05/mockup-studio-foundation
```
**B. Dari patch:**
```
git clone https://github.com/alvnhrmwn/ts-projectx-website
cd ts-projectx-website
git checkout -b ts05/mockup-studio-foundation cfaa8ef
git am /path/ke/patches/*.patch
git push -u origin ts05/mockup-studio-foundation
```
**C. Dari ZIP (tanpa riwayat):** ekstrak di atas checkout `cfaa8ef` pada branch baru, `git add -A`, commit, push.

Lalu buka draft PR `ts05/mockup-studio-foundation` → `main`. Isi deskripsi ada di bagian akhir dokumen ini.

## Daftar perubahan
- Identitas visual resmi (Cream, Aqua Teal, Electric Blue, Lime, Orange; Montserrat, Poppins, Anton di-host sendiri).
- Halaman: beranda, katalog, portofolio, paket event & sewa HT, partnership, kontak, Mockup Studio, editor, akun, admin (noindex). Privacy, Terms, Data Deletion lama tidak diubah.
- Registrasi: validasi, persetujuan layanan wajib dan promo terpisah, kode `TS-XXXXXX`, adaptor sintetis (UJI) dan adaptor live ke gateway TS-02 (draft PR #63, mati).
- Editor 2D (Konva): unggah PNG/JPG/WebP (SVG dan executable ditolak berdasarkan isi file), teks, bentuk, warna, rotasi, layer, undo/redo, area cetak, depan/belakang, simpan di perangkat, unduh 2400 px bertanda air, minta penawaran.
- Pratinjau 3D (Three.js r170): 5 model GLB sintetis (ID card, keychain akrilik, pin, mug, tumbler), mesh `body`/`print` ber-UV 0..1, tekstur dari desain 2D, rotasi, zoom, sudut pandang, warna, unduh 2048 px bertanda air, fallback 2D tanpa WebGL.
- Admin: area cetak visual, warna, dimensi, aktif/nonaktif, QC (template sintetis tidak bisa lulus), riwayat versi, statistik event bertanda simulasi, ekspor `products.json`.
- Pencatatan event BI idempoten tanpa data pribadi.
- Dokumen: audit, kebutuhan aset + checklist CSV, kontrak registrasi, model data, draf privasi.

## Dependency
- Runtime (di-vendor di repo, tanpa CDN): Konva 9.3.22 (MIT), Three.js r170 + GLTFLoader, OrbitControls, BufferGeometryUtils (MIT), font Montserrat/Poppins/Anton (OFL).
- Pengembangan: Node.js 22. Tanpa dependency npm untuk tes unit. Tes browser memakai `playwright@1.63.0` (dipasang di CI dengan `--no-save`).
- Tanpa API berbayar, tanpa layanan baru.

## Build dan jalankan
- Situs statis, tanpa build di server (GitHub Pages tetap). Setelah mengubah kerangka halaman: `npm run pages`.
- Server lokal: `npm run serve` lalu buka `http://127.0.0.1:8080/`.
- Model 3D sintetis dibuat ulang dengan `node scripts/make-synthetic-models.mjs`.
- Konfigurasi publik: `assets/js/config.js` (lingkungan `uji`, registrasi `sintetis`, `apiBase` dan `whatsappAdmin` kosong sampai Owner mengisi).

## Migrasi
- Website: tidak ada database dan tidak ada migrasi.
- Gateway TS-02 (draft PR #63, terpisah): `migrations-on-approval/20261229_mockup_registration.sql`, dijalankan hanya setelah persetujuan Owner dan TS-02.

## Hasil pengujian (29 Des 2026)
- `npm test`: 23/23 lulus (registrasi, validasi file, watermark, riwayat, event, produk, template, model GLB, admin).
- `npm run check-pages`: halaman sesuai sumber.
- Model GLB: terbaca oleh GLTFLoader Three.js (diuji di Node).
- Uji browser `tests/e2e/studio.e2e.mjs` (Chromium desktop dan Pixel 7): **belum pernah dijalankan** karena sesi tidak punya browser; akan jalan di job CI `e2e` setelah push.
- Gateway PR #63: 13/13 acceptance PostgreSQL, `npm test` 405/405, CI hijau.

## Deskripsi draft PR (salin)
Before: website TS PROJECTX hanya halaman profil statis bertema gelap tanpa katalog, Mockup Studio, akun atau admin.

After: website memakai identitas resmi TS dan memuat katalog, paket event, partnership, kontak, serta TS Mockup Studio gratis: registrasi dengan verifikasi WhatsApp (adaptor sintetis di UJI), editor 2D, pratinjau 3D GLB, unduhan bertanda air, riwayat mockup di perangkat, dan admin template. Template dan model masih sintetis sampai aset produk resmi tersedia.

How: situs statis tanpa build server; Konva dan Three.js di-vendor; data produk di `data/products.json`, model di `models/`; tes unit Node dan tes browser Playwright di CI. Jangan merge sebelum persetujuan Owner.
