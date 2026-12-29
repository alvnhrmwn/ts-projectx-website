# Kontrak registrasi Mockup Studio ↔ TS-02 (draf, belum aktif)

Status: draf untuk disepakati TS-02, TS-04 dan TS-00. Tidak ada endpoint live, migrasi produksi atau perubahan konfigurasi WhatsApp.

## Alur
1. Website memvalidasi formulir (`assets/js/registration-form.js`) lalu `POST {gateway}/api/public/mockup/registrations` dengan payload minimal.
2. Gateway membuat permintaan: kode `TS-XXXXXX` (alfabet tanpa huruf mirip), disimpan sebagai hash SHA-256, berlaku 15 menit, sekali pakai. Balasan: `registration_id`, `code`, `poll_token`, `expires_at`.
3. Konsumen membuka `wa.me/{admin}` dengan pesan berisi kode dan mengirimnya dari nomornya sendiri.
4. Webhook gateway yang sudah ada menerima pesan. Pencocokan deterministik, tanpa Claude/GPT: kode cocok, nomor pengirim = nomor terdaftar, belum kedaluwarsa, belum dipakai, `message_id` belum pernah diproses.
5. Gateway mengirim balasan persetujuan dengan jalur kirim existing (tunduk Emergency Stop, batas pesan, pemblokiran pesan berbayar; pesan masuk konsumen membuka jendela layanan 24 jam).
6. Akses diberikan hanya setelah status kirim balasan `sent` atau lebih. Website melakukan polling `GET .../registrations/{id}` dengan header `X-Poll-Token` dan menerima `session_token` sekali.
7. Intake tervalidasi disimpan sebagai `crm_pending` sampai jembatan INT-CRM aktif dan ERP mengirim acknowledgement.

## Keamanan
- Rate limit: per IP dan per nomor (mis. 5 permintaan per jam per nomor), percobaan kode salah maks 5 per permintaan.
- Replay: kode sekali pakai, deduplikasi `message_id`, token polling terikat permintaan.
- Akun milik orang lain: kode hanya berlaku bila dikirim dari nomor yang didaftarkan.
- Jalur verifikasi tidak tersedia (Emergency Stop, kirim gagal, gateway tidur): status `unavailable`, akses tidak dibuka, konsumen diarahkan ke admin.
- Sesi: token acak 256-bit, disimpan hash di server, kedaluwarsa 30 hari, bisa dicabut admin.

## Data yang dikirim ke CRM (setelah kontrak aktif)
Nama, nomor terverifikasi, kota, provinsi, jenis konsumen, sumber akuisisi, email opsional, persetujuan layanan dan promosi (terpisah, bertanggal), data organisasi bila ada. Tidak ada NIK atau artwork. Satu nomor = satu identitas kontak; organisasi menjadi relasi terpisah.
