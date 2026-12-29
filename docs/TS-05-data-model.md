# Struktur data calon konsumen — TS-05

Sumber kebenaran: website memvalidasi (`assets/js/registration-form.js`), gateway memvalidasi ulang dan menyimpan setelah verifikasi WhatsApp (draft PR #63, skema `mockup`). ERP tetap sumber CRM resmi; data ini dikirim sebagai intake pending sampai kontrak INT-CRM aktif.

## Entitas
| Entitas | Kunci | Isi |
| --- | --- | --- |
| Kontak | nomor WhatsApp terverifikasi (628…) | nama lengkap, kota/kabupaten, provinsi, email opsional, kelompok (personal/organisasi/bisnis), kategori, institusi pendidikan (personal, opsional), sumber akuisisi, waktu persetujuan layanan, waktu persetujuan promo (terpisah, bisa dicabut), tanggal registrasi pertama |
| Organisasi/usaha | nama ternormalisasi + jenis | nama, jenis, institusi induk, fakultas/prodi |
| Relasi kontak–organisasi | kontak + organisasi + nama kegiatan | peran/jabatan, nama kegiatan, jadwal, perkiraan jumlah produk |
| Registrasi | id | hash kode, status, waktu kedaluwarsa, intake mentah, percobaan salah |
| Sesi | hash token | kontak, kedaluwarsa, pencabutan |
| Event aktivitas | event_id (idempoten) | jenis, waktu, sumber, Product ID, versi template, simulasi/aktual; tanpa nama, nomor atau artwork |

Satu orang = satu kontak, boleh mewakili banyak organisasi. Data kebutuhan produk dikumpulkan bertahap (kegiatan, jumlah) lewat registrasi berikutnya, percakapan dan transaksi, bukan di formulir awal.

## Kategori
- Personal: Mahasiswa, Pelajar, Masyarakat umum, Pekerja, Wirausaha, Lainnya.
- Organisasi: Organisasi kampus, Kepanitiaan acara, Kelompok KKN, Komunitas, Organisasi sekolah, Lainnya.
- Bisnis dan institusi: UMKM, Perusahaan, Sekolah, Perguruan tinggi, Instansi, Lainnya.

## Yang tidak dikumpulkan
NIK, tanggal lahir, alamat rumah, data kesehatan, agama, atau data lain yang tidak perlu untuk layanan.

## Pembedaan untuk analisis
Pengguna (pernah membuka Studio) ≠ kontak terverifikasi ≠ prospek (ada di CRM ERP) ≠ pelanggan (punya pesanan tertaut) ≠ transaksi. Event dari lingkungan UJI bertanda `simulasi` dan tidak boleh dicampur dengan data aktual. Publikasi/seminar hanya memakai agregat anonim.
