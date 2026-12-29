// Menghasilkan halaman HTML statis dari satu kerangka (header, footer, meta) supaya GitHub Pages
// tetap melayani file statis tanpa langkah build di server. Jalankan: npm run pages. --check gagal bila hasil belum diperbarui.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const products = JSON.parse(readFileSync(join(root, 'data/products.json'), 'utf8')).products;
const check = process.argv.includes('--check');

const NAV = [
  ['index.html', 'Beranda'], ['katalog.html', 'Katalog'], ['portofolio.html', 'Portofolio'],
  ['studio/index.html', 'Mockup Studio'], ['paket-event.html', 'Paket Event'], ['partnership.html', 'Partnership'], ['kontak.html', 'Kontak']
];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function page({ file, title, description, body, scripts = [], noindex = false }) {
  const depth = file.split('/').length - 1;
  const r = depth ? '../'.repeat(depth) : '';
  const nav = NAV.map(([href, label]) => `<a href="${r}${href}"${href === file ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const js = scripts.map(s => `<script type="module" src="${r}${s}"></script>`).join('');
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | TS PROJECTX</title><meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#F6F4E9">${noindex ? '<meta name="robots" content="noindex,nofollow">' : ''}<link rel="stylesheet" href="${r}assets/css/ts.css">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' https://*.onrender.com; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">
</head><body>
<a class="skip" href="#isi">Lewati ke isi</a>
<div class="env-banner" data-env-banner hidden>Lingkungan UJI: data di halaman ini sintetis dan tidak dikirim ke sistem produksi.</div>
<header class="site-head"><div class="wrap"><a class="brand" href="${r}index.html">TS PROJECTX<span>.</span></a>
<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav class="nav" id="nav" aria-label="Navigasi utama">${nav}</nav></div></header>
<main id="isi">${body(r)}</main>
<footer class="site-foot"><div class="wrap"><div><strong>TS PROJECTX</strong> · Secang, Kabupaten Magelang, Jawa Tengah</div>
<div><a href="${r}privacy.html">Kebijakan privasi</a> · <a href="${r}terms.html">Ketentuan layanan</a> · <a href="${r}data-deletion.html">Penghapusan data</a></div></div></footer>
<script type="module" src="${r}assets/js/site.js"></script>${js}
</body></html>
`;
}

const ctaWA = r => `<a class="btn" href="${r}kontak.html">Konsultasi via WhatsApp</a>`;
const statusTag = p => p.template.status === 'sintetis-uji' ? '<span class="tag warn">Template uji</span>' : '<span class="tag">Segera di Studio</span>';
const byPriority = n => products.filter(p => p.priority === n);

const pages = [
  { file: 'index.html', title: 'Custom Merchandise & Printing', description: 'TS PROJECTX — merchandise custom, percetakan dan produksi kreatif untuk organisasi, kampus, komunitas dan acara di Magelang.',
    body: r => `<section class="wrap hero"><div><div class="eyebrow">Magelang · Custom merchandise · Printing</div>
<h1>Desain Anda, langsung terlihat di produk.</h1>
<p class="lead">TS PROJECTX memproduksi merchandise custom untuk organisasi kampus, kepanitiaan acara, kelompok KKN, komunitas, sekolah dan bisnis. Coba desain Anda di TS Mockup Studio, gratis.</p>
<p><a class="btn" href="${r}studio/index.html">Coba Mockup Studio</a> <a class="btn ghost" href="${r}katalog.html">Lihat katalog</a></p></div>
<div class="hero-mark" aria-hidden="true"><i></i><b>Gratis</b><span class="kpi">TS<br>STUDIO</span></div></section>
<section class="section"><div class="wrap"><div class="eyebrow">01 · Cara kerja</div><h2>Dari ide sampai produksi.</h2>
<div class="grid g3"><article class="card"><span class="kpi" style="font-size:40px;color:var(--teal)">01</span><h3>Coba di Studio</h3><p>Unggah logo atau artwork, atur posisi dan warna, lalu unduh preview bertanda air.</p></article>
<article class="card"><span class="kpi" style="font-size:40px;color:var(--teal)">02</span><h3>Minta penawaran</h3><p>Kirim mockup dan kebutuhan Anda ke admin TS lewat WhatsApp. Harga mengikuti daftar harga resmi TS.</p></article>
<article class="card"><span class="kpi" style="font-size:40px;color:var(--teal)">03</span><h3>Produksi</h3><p>Setelah desain dan pesanan disepakati, tim TS memproses produksi sesuai spesifikasi.</p></article></div></div></section>
<section class="section"><div class="wrap"><div class="eyebrow">02 · Produk utama</div><h2>Paling sering dipesan untuk acara.</h2>
<div class="grid g4">${byPriority(1).map(p => `<article class="card"><span class="tag">${esc(p.category)}</span><h3>${esc(p.name)}</h3></article>`).join('')}</div>
<p style="margin-top:20px"><a href="${r}katalog.html">Semua produk →</a></p></div></section>
<section class="section"><div class="wrap cta-band"><div><h2>Punya acara dalam waktu dekat?</h2><p>Lihat paket merchandise event dan layanan sewa HT.</p></div><a class="btn" href="${r}paket-event.html">Paket event</a></div></section>` },

  { file: 'katalog.html', title: 'Katalog produk', description: 'Katalog merchandise custom TS PROJECTX: vest, lanyard, ID card, keychain, pin, kaos, totebag, mug, tumbler, plakat, sticker dan banner.',
    body: r => `<section class="wrap" style="padding:56px 0 24px"><div class="eyebrow">Katalog</div><h1 style="font-size:clamp(36px,5vw,64px)">Produk TS PROJECTX</h1>
<p>Harga, bahan dan pilihan warna dikonfirmasi oleh admin sesuai daftar harga resmi TS. Halaman ini tidak mencantumkan harga agar selalu sesuai data terbaru.</p></section>
${[1, 2, 3].map(n => `<section class="section"><div class="wrap"><div class="eyebrow">Kelompok ${n}</div><div class="grid g4">${byPriority(n).map(p => `<article class="card" data-product="${p.slug}"><span class="tag">${esc(p.category)}</span><h3>${esc(p.name)}</h3><p style="font-size:14px">${statusTag(p)}</p></article>`).join('')}</div></div></section>`).join('')}
<section class="section"><div class="wrap cta-band"><div><h2>Tidak menemukan produk Anda?</h2><p>Tanyakan langsung ke admin TS.</p></div>${ctaWA(r)}</div></section>` },

  { file: 'portofolio.html', title: 'Portofolio produksi', description: 'Dokumentasi produksi nyata TS PROJECTX.',
    body: r => `<section class="wrap" style="padding:56px 0"><div class="eyebrow">Portofolio</div><h1 style="font-size:clamp(36px,5vw,64px)">Produksi nyata TS.</h1>
<p>Galeri ini hanya akan memuat foto produksi asli yang dipilih Owner, dengan izin dari pelanggan atau mitra yang bersangkutan.</p>
<div class="note">Foto portofolio belum dipilih. Sementara ini dokumentasi terbaru ada di Instagram TS PROJECTX.</div>
<p style="margin-top:20px"><a class="btn ghost" href="https://www.instagram.com/ts_projectx/" rel="noopener">Instagram @ts_projectx</a></p></section>` },

  { file: 'paket-event.html', title: 'Paket merchandise event & sewa HT', description: 'Paket merchandise untuk acara, kepanitiaan dan KKN, serta layanan penyewaan HT dari TS PROJECTX.',
    body: r => `<section class="wrap" style="padding:56px 0 24px"><div class="eyebrow">Paket event</div><h1 style="font-size:clamp(36px,5vw,64px)">Satu vendor untuk kebutuhan acara.</h1>
<p>Gabungkan beberapa produk untuk kepanitiaan, peserta dan tamu. Isi paket dan harga disusun admin sesuai kebutuhan dan daftar harga resmi.</p></section>
<section class="section"><div class="wrap grid g2"><article class="card"><span class="tag">Merchandise</span><h3>Paket kepanitiaan dan peserta</h3><p>Contoh kombinasi: vest, ID card dan lanyard, keychain atau pin. Komposisi akhir mengikuti kebutuhan acara Anda.</p>${ctaWA(r)}</article>
<article class="card"><span class="tag">Penyewaan</span><h3>Sewa HT</h3><p>Ketersediaan unit dan tarif dikonfirmasi admin untuk tanggal acara Anda.</p>${ctaWA(r)}</article></div></section>` },

  { file: 'partnership.html', title: 'Partnership', description: 'Kerja sama TS PROJECTX dengan organisasi, komunitas dan acara.',
    body: r => `<section class="wrap" style="padding:56px 0"><div class="eyebrow">Partnership</div><h1 style="font-size:clamp(36px,5vw,64px)">Tumbuh bersama komunitas.</h1>
<p>TS PROJECTX terbuka untuk kerja sama dengan organisasi kampus, kepanitiaan, kelompok KKN dan komunitas. Ketentuan kerja sama dibahas langsung dengan Owner.</p>
<div class="note">Bentuk, syarat dan benefit partnership menunggu ketentuan resmi Owner sebelum ditampilkan.</div><p style="margin-top:20px">${ctaWA(r)}</p></section>` },

  { file: 'kontak.html', title: 'Kontak & pemesanan', description: 'Hubungi TS PROJECTX untuk konsultasi dan pemesanan merchandise.',
    body: r => `<section class="wrap" style="padding:56px 0"><div class="eyebrow">Kontak</div><h1 style="font-size:clamp(36px,5vw,64px)">Mari mulai proyek Anda.</h1>
<div class="grid g2"><article class="card"><h3>WhatsApp admin</h3><p data-wa-slot>Nomor WhatsApp admin akan ditampilkan setelah dikonfirmasi.</p></article>
<article class="card"><h3>Email dan Instagram</h3><p><a href="mailto:ts.projectx@zohomail.com">ts.projectx@zohomail.com</a><br><a href="https://www.instagram.com/ts_projectx/" rel="noopener">Instagram @ts_projectx</a></p></article></div></section>` },

  { file: 'studio/index.html', title: 'TS Mockup Studio', description: 'Visualisasikan desain Anda pada produk TS PROJECTX secara gratis.', scripts: ['assets/js/registration.js'],
    body: r => `<section class="wrap hero" style="align-items:start"><div><div class="eyebrow">TS Mockup Studio · Gratis</div>
<h1 style="font-size:clamp(36px,5.5vw,72px)">Lihat desain Anda di produk TS.</h1>
<p class="lead">Daftar sekali dengan nomor WhatsApp Anda. Setelah terverifikasi, Anda bisa membuat, menyimpan dan mengunduh preview mockup bertanda air TS PROJECTX.</p>
<div class="note">Preview bukan file produksi final. Warna di layar bisa berbeda dengan hasil cetak.</div></div>
<div class="card" id="reg-card"><div data-reg-closed hidden><h3>Pendaftaran belum dibuka</h3><p>Mockup Studio sedang disiapkan. Silakan hubungi admin untuk dibuatkan mockup.</p></div>
<form id="reg-form" novalidate hidden>
<h3>Daftar akses Studio</h3>
<div class="field"><label for="full_name">Nama lengkap</label><input id="full_name" name="full_name" type="text" autocomplete="name" required><div class="err" data-err="full_name"></div></div>
<div class="field"><label for="whatsapp">Nomor WhatsApp</label><input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xxxxxxxxxx" required><div class="err" data-err="whatsapp"></div></div>
<div class="row"><div class="field"><label for="city">Kota/kabupaten</label><input id="city" name="city" type="text" required><div class="err" data-err="city"></div></div>
<div class="field"><label for="province">Provinsi</label><input id="province" name="province" type="text" required><div class="err" data-err="province"></div></div></div>
<fieldset><legend>Anda mendaftar sebagai</legend><div class="seg">
<label><input type="radio" name="group" value="personal"><span>Personal</span></label>
<label><input type="radio" name="group" value="organisasi"><span>Organisasi</span></label>
<label><input type="radio" name="group" value="bisnis"><span>Bisnis/institusi</span></label></div><div class="err" data-err="group"></div>
<div class="field" style="margin-top:14px"><label for="consumer_type">Kategori</label><select id="consumer_type" name="consumer_type"></select><div class="err" data-err="consumer_type"></div></div>
<div data-group="personal" hidden><div class="field"><label for="institution">Institusi pendidikan (opsional)</label><input id="institution" name="institution" type="text"></div></div>
<div data-group="organisasi bisnis" hidden>
<div class="field"><label for="org_name">Nama organisasi/usaha</label><input id="org_name" name="org_name" type="text"><div class="err" data-err="org_name"></div></div>
<div class="field"><label for="org_role">Peran atau jabatan Anda</label><input id="org_role" name="org_role" type="text"><div class="err" data-err="org_role"></div></div></div>
<div data-group="organisasi" hidden>
<div class="row"><div class="field"><label for="org_parent">Institusi induk (opsional)</label><input id="org_parent" name="org_parent" type="text"></div>
<div class="field"><label for="org_faculty">Fakultas/prodi (opsional)</label><input id="org_faculty" name="org_faculty" type="text"></div></div>
<div class="row"><div class="field"><label for="event_name">Nama kegiatan (opsional)</label><input id="event_name" name="event_name" type="text"></div>
<div class="field"><label for="event_date">Jadwal kegiatan (opsional)</label><input id="event_date" name="event_date" type="date"></div></div>
<div class="field"><label for="estimated_quantity">Perkiraan jumlah produk (opsional)</label><input id="estimated_quantity" name="estimated_quantity" type="number" min="1" step="1"></div></div>
</fieldset>
<div class="row"><div class="field"><label for="acquisition_source">Mengenal TS dari</label><select id="acquisition_source" name="acquisition_source"></select><div class="err" data-err="acquisition_source"></div></div>
<div class="field"><label for="email">Email (opsional)</label><input id="email" name="email" type="email" autocomplete="email"><div class="err" data-err="email"></div></div></div>
<div class="field check"><input id="consent_service" name="consent_service" type="checkbox"><label for="consent_service">Saya setuju data ini digunakan TS PROJECTX untuk layanan Mockup Studio, komunikasi dan penawaran yang saya minta, sesuai <a href="${r}privacy.html">kebijakan privasi</a>.</label></div><div class="err" data-err="consent_service"></div>
<div class="field check"><input id="consent_promo" name="consent_promo" type="checkbox"><label for="consent_promo">Saya bersedia menerima info promo dari TS PROJECTX (opsional, bisa dibatalkan kapan saja).</label></div>
<button class="btn" type="submit">Lanjut verifikasi WhatsApp</button>
</form>
<div id="reg-verify" hidden aria-live="polite"></div></div></section>` },

  { file: 'studio/editor.html', title: 'Editor Mockup', description: 'Editor mockup 2D TS Mockup Studio.', scripts: ['vendor/konva-9.3.22.min.js?classic', 'assets/js/studio/editor.js'],
    body: r => `<section class="studio" id="studio" data-root="${r}"><div class="studio-gate" data-gate hidden><div class="wrap" style="padding:56px 0"><h2>Akses Studio perlu verifikasi</h2><p>Daftar dan verifikasi nomor WhatsApp Anda terlebih dahulu.</p><a class="btn" href="${r}studio/index.html">Daftar akses</a></div></div>
<div class="studio-app" data-app hidden>
<aside class="studio-side">
<div class="panel"><label for="product">Produk</label><select id="product"></select><p class="hint" data-template-note></p>
<div class="seg" data-views role="group" aria-label="Sisi produk"></div></div>
<div class="panel"><div class="panel-title">Tambah</div>
<label class="btn sm ghost upload"><input type="file" id="upload" accept="image/png,image/jpeg,image/webp" hidden>Unggah artwork</label>
<button class="btn sm ghost" data-add="text" type="button">Teks</button><button class="btn sm ghost" data-add="rect" type="button">Kotak</button><button class="btn sm ghost" data-add="circle" type="button">Lingkaran</button>
<div class="err" data-upload-err></div></div>
<div class="panel"><div class="panel-title">Warna produk</div><div class="swatches" data-product-colors></div><p class="hint">Warna produk uji. Pilihan warna resmi menunggu data Owner.</p></div>
<div class="panel" data-props hidden><div class="panel-title">Objek terpilih</div>
<label for="p-color">Warna</label><input id="p-color" type="color">
<label for="p-text" data-text-only>Teks</label><input id="p-text" type="text" data-text-only>
<label for="p-rot">Rotasi</label><input id="p-rot" type="range" min="-180" max="180">
<div class="btnrow"><button class="btn sm ghost" data-act="up" type="button">Naik</button><button class="btn sm ghost" data-act="down" type="button">Turun</button><button class="btn sm ghost" data-act="del" type="button">Hapus</button></div></div>
<div class="panel"><div class="panel-title">Layer</div><ol class="layers" data-layers></ol></div>
</aside>
<div class="studio-main"><div class="toolbar">
<button class="btn sm ghost" data-act="undo" type="button" disabled>Undo</button><button class="btn sm ghost" data-act="redo" type="button" disabled>Redo</button>
<label class="check" style="margin-left:8px"><input type="checkbox" data-toggle-area checked> Area cetak</label>
<span class="spacer"></span><span class="hint" data-save-state></span>
<button class="btn sm teal" data-act="toggle3d" type="button" hidden>Tampilan 3D</button><button class="btn sm ghost" data-act="save" type="button">Simpan</button><button class="btn sm" data-act="download" type="button">Unduh preview</button><button class="btn sm teal" data-act="quote" type="button">Minta penawaran</button></div>
<p class="hint" data-quote-note hidden style="padding:8px 16px"></p>
<div class="stage-wrap"><div id="stage"></div></div>
<div class="stage3d" data-3d hidden><div class="toolbar"><span class="hint" data-3d-note></span><span class="spacer"></span>
<button class="btn sm ghost" data-view3d="depan" type="button">Depan</button><button class="btn sm ghost" data-view3d="samping" type="button">Samping</button><button class="btn sm ghost" data-view3d="belakang" type="button">Belakang</button><button class="btn sm ghost" data-view3d="miring" type="button">Miring</button>
<button class="btn sm ghost" data-zoom="0.85" type="button" aria-label="Perbesar">+</button><button class="btn sm ghost" data-zoom="1.18" type="button" aria-label="Perkecil">−</button>
<button class="btn sm" data-act3d="download" type="button">Unduh 3D</button><button class="btn sm ghost" data-act3d="close" type="button">Kembali ke 2D</button></div>
<div class="canvas3d" data-3d-canvas></div><p class="hint" style="padding:8px 16px">Putar dengan menyeret, perbesar dengan cubit atau scroll. Preview bertanda air, bukan file produksi.</p></div>
<p class="hint" style="padding:8px 16px">Preview bertanda air, bukan file produksi final. Artwork Anda tidak diubah selain posisi, ukuran, rotasi dan urutan yang Anda atur.</p></div>
</div></section>` },

  { file: 'admin/index.html', title: 'Admin Mockup Studio', description: 'Pengelolaan template dan statistik TS Mockup Studio.', scripts: ['vendor/konva-9.3.22.min.js?classic', 'assets/js/admin/admin.js'], noindex: true,
    body: r => `<section class="wrap" id="admin" data-root="${r}" style="padding:40px 0">
<div class="eyebrow">Admin · lingkungan UJI</div><h1 style="font-size:clamp(28px,4vw,48px)">Admin Mockup Studio</h1>
<div class="note">Halaman ini mengelola data template secara lokal dan menghasilkan products.json untuk ditinjau lewat GitHub. Akses admin produksi memakai login terpisah dari konsumen (rencana: login dashboard gateway dengan MFA) dan aktif setelah disetujui Owner.</div>
<div class="seg" style="margin:20px 0"><button class="btn sm on" data-tab="templates" type="button">Template</button><button class="btn sm ghost" data-tab="stats" type="button">Statistik</button><button class="btn sm ghost" data-tab="consumers" type="button">Konsumen</button></div>
<div data-pane="templates"><p data-dirty hidden class="note ok">Ada perubahan yang belum diunduh. <button class="btn sm" type="button" data-download>Unduh products.json</button></p>
<div class="table-wrap"><table class="table"><thead><tr><th>Produk</th><th>Prioritas</th><th>Status</th><th>Versi</th><th>QC</th><th>Aktif</th><th></th></tr></thead><tbody data-products></tbody></table></div>
<div class="card" data-editor hidden style="margin-top:20px"><h3 data-editor-title></h3><p class="note" data-sintetis>Template sintetis: bentuk dan ukuran bukan spesifikasi resmi, dan tidak bisa lulus QC sebelum aset master Owner tersedia.</p>
<div class="grid g2"><div><p class="hint">Seret dan ubah ukuran kotak biru untuk mengatur area cetak.</p><div id="area-stage"></div></div>
<div><div class="field"><label for="f-photo">Foto master (PNG/JPG/WebP, latar transparan disarankan)</label><div class="row"><input id="f-photo" type="file" accept="image/png,image/jpeg,image/webp"><select id="f-photo-side" aria-label="Sisi foto"><option>depan</option><option>belakang</option><option>samping</option></select></div></div>
<label class="check"><input type="checkbox" id="f-active"> Template aktif di editor</label>
<div class="field"><label for="f-colors">Warna resmi (satu per baris: nama #RRGGBB)</label><textarea id="f-colors" rows="4" placeholder="Hitam #16151F"></textarea></div>
<div class="row"><div class="field"><label for="f-w">Lebar</label><input id="f-w" type="number" min="0" step="0.1"></div><div class="field"><label for="f-h">Tinggi</label><input id="f-h" type="number" min="0" step="0.1"></div></div>
<div class="row"><div class="field"><label for="f-d">Tebal (opsional)</label><input id="f-d" type="number" min="0" step="0.1"></div><div class="field"><label for="f-unit">Satuan</label><select id="f-unit"><option>cm</option><option>mm</option></select></div></div>
<fieldset><legend>QC</legend><div data-qc></div><label class="check"><input type="checkbox" id="f-approve"> Setujui template (QC lulus)</label></fieldset>
<button class="btn" type="button" data-apply>Terapkan perubahan</button><p class="hint" data-msg aria-live="polite"></p>
<div class="panel-title" style="margin-top:16px">Riwayat versi</div><ol class="hint" data-history></ol></div></div></div></div>
<div data-pane="stats" hidden><div data-stats></div></div>
<div data-pane="consumers" hidden><p>Data konsumen terverifikasi tersimpan di gateway (skema <code>mockup</code>, draft PR #63) dan diteruskan ke CRM ERP setelah kontrak INT-CRM aktif. Halaman ini akan menampilkan data sesuai hak akses setelah API admin disetujui. Struktur data: personal, organisasi dan bisnis, satu nomor satu identitas kontak.</p><p><a class="btn ghost" href="${r}studio/editor.html">Buat mockup atas nama konsumen</a></p></div>
</section>` },
  { file: 'akun.html', title: 'Akun & riwayat mockup', description: 'Riwayat mockup TS Mockup Studio.', scripts: ['assets/js/account.js'],
    body: r => `<section class="wrap" style="padding:56px 0"><div class="eyebrow">Akun</div><h1 style="font-size:clamp(32px,4.5vw,56px)">Riwayat mockup</h1>
<p>Proyek tersimpan di perangkat ini. Sinkronisasi ke akun lintas perangkat aktif setelah layanan akun disetujui.</p><div id="projects" class="grid g3"></div>
<p style="margin-top:20px"><a class="btn" href="${r}studio/editor.html">Buka editor</a> <button class="btn ghost" type="button" data-logout>Keluar</button></p></section>` }
];

let stale = [];
for (const p of pages) {
  const out = page(p).replace('src="../vendor/konva-9.3.22.min.js?classic" type="module"', '').replace(/<script type="module" src="([^"]*konva[^"]*)\?classic"><\/script>/, '<script src="$1"></script>');
  const target = join(root, p.file);
  if (check) { if (!existsSync(target) || readFileSync(target, 'utf8') !== out) stale.push(p.file); continue; }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, out);
}
if (check && stale.length) { console.error('Halaman belum diperbarui: ' + stale.join(', ') + '. Jalankan npm run pages.'); process.exit(1); }
console.log(check ? 'Halaman sesuai sumber.' : `Menulis ${pages.length} halaman.`);
