# Kebutuhan aset master — TS-05 Mockup Studio

Tidak ada dimensi, warna, bahan atau bentuk yang dikarang. Semua isian di bawah berasal dari Owner. Selama aset belum ada, editor memakai aset uji berlabel "template sintetis, belum QC".

## Yang sudah ada (Asset Library Supabase, belum ditinjau untuk website)
- Logo resmi `Logo-TS-ProjectX-HD.png` (±850 KB). Perlu versi latar transparan, dan SVG bila ada.
- 13 foto produk dari WhatsApp (960×1280, potret), belum berlabel produk. 4 foto vest adalah American Drill (catatan Owner).
- 1 video produk, 1 foto workshop. Draf Canva dan hasil Nano Banana bukan foto produksi nyata, jadi tidak dipakai sebagai portofolio.

## Yang dibutuhkan untuk SETIAP produk
1. **Foto master:** depan, belakang, dan samping bila relevan; latar polos, cahaya rata, tanpa artwork, minimal 2000 px sisi pendek. Satu foto per pilihan warna, atau satu foto warna terang untuk diwarnai ulang.
2. **Dimensi aktual:** lebar × tinggi (× tebal) dengan satuan.
3. **Area cetak:** posisi dan ukuran per sisi (depan, belakang, lengan, dsb.), dan metode cetak per area (sablon, DTF, bordir, UV, sublim, laser).
4. **Material dan finishing:** bahan, tekstur (doff/glossy/transparan), warna tali atau aksesori.
5. **Pilihan warna resmi:** nama warna dan kode warna (hex atau kode pantone/kain) yang benar-benar tersedia.
6. **Batasan produksi** yang memengaruhi desain: jumlah warna maksimal, ukuran minimum teks/garis, area aman.
7. **Product ID resmi ERP** untuk pemetaan data.

## Status dan kebutuhan model 3D per produk
| Prioritas | Produk | Status di Studio | Model 3D yang dibutuhkan |
| --- | --- | --- | --- |
| 1 | Vest American Drill | belum ada | Model kain/pakaian (rig badan) — prioritas setelah bentuk dasar |
| 1 | Vest Ripstop | belum ada | Pakai ulang model vest, beda tekstur material |
| 1 | Lanyard | template 2D uji | Pita datar melengkung (cloth/curve) |
| 1 | ID Card | template 2D uji + model 3D uji | Plat tipis (dipakai ulang untuk plakat, keychain) |
| 1 | Keychain akrilik | template 2D uji + model 3D uji | Plat akrilik transparan + ring |
| 1 | Keychain carabiner | belum ada | Plat + carabiner logam |
| 1 | Pin | template 2D uji + model 3D uji | Silinder pipih |
| 1 | Pin akrilik | belum ada | Plat akrilik bentuk bebas (die-cut) |
| 2 | Kaos | belum ada | Model pakaian (rig badan) |
| 2 | Jersey | belum ada | Pakai ulang model kaos, beda potongan |
| 2 | Totebag | belum ada | Kain datar dengan tali |
| 2 | String Bag | belum ada | Kain datar dengan tali serut |
| 2 | Mug | template 2D uji + model 3D uji | Silinder + gagang |
| 2 | Tumbler | template 2D uji + model 3D uji | Silinder |
| 2 | Notebook | belum ada | Balok tipis (cover depan/belakang) |
| 2 | Plakat akrilik | belum ada | Plat tebal + dudukan |
| 2 | Slayer satin | belum ada | Kain datar panjang |
| 3 | Kipas Uchiwa | belum ada | Plat bulat + gagang |
| 3 | Sticker custom | belum ada | Bidang datar die-cut (cukup 2D) |
| 3 | Sticker Pack A5 | belum ada | Bidang datar (cukup 2D) |
| 3 | Sticker Pack A6 | belum ada | Bidang datar (cukup 2D) |
| 3 | Banner 280 gsm | belum ada | Bidang datar (cukup 2D) |
| 3 | Banner 330 gsm | belum ada | Bidang datar (cukup 2D) |
| 3 | Banner 440 gsm | belum ada | Bidang datar (cukup 2D) |

Model 3D dibuat di Blender dari foto dan dimensi di atas, diekspor GLB dengan dua material: `body` (badan produk) dan `print` (area cetak, UV 0..1). Model dipakai ulang antar produk yang bentuknya sama untuk mengurangi pekerjaan.

## Data dan keputusan lain
- Nomor WhatsApp admin resmi untuk tautan registrasi (belum diberikan; tidak diambil dari repo lama).
- Foto portofolio produksi nyata yang boleh dipublikasikan, dengan izin pelanggan atau mitra.
- Isi paket event, ketentuan sewa HT, dan ketentuan partnership untuk website.
- Persetujuan teks kebijakan privasi (draf di `docs/TS-05-privacy-draft.md`) dan masa simpan data registrasi yang tidak berlanjut.
