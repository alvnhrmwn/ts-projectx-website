# ts-projectx-website
Website resmi TS PROJECTX — Custom Merchandise, Printing & Creative Production — beserta TS Mockup Studio.

Statis dan tanpa build di server (GitHub Pages). Halaman dihasilkan dari `scripts/build-pages.mjs`; setelah mengubah kerangka atau isi halaman jalankan `npm run pages`, lalu `npm test`.

- `assets/js/studio/` editor 2D (Konva, lokal di browser), validasi unggahan, watermark, riwayat, pencatatan event.
- `assets/js/config.js` feature flag. Default lingkungan `uji`: registrasi memakai adaptor sintetis, tanpa server.
- `data/products.json` daftar produk. Dimensi dan warna sengaja `null` sampai dikonfirmasi Owner.
- `docs/` audit, kebutuhan aset, kontrak registrasi dengan TS-02, draf kebijakan privasi.
