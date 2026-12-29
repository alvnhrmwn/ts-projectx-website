// Uji browser nyata (Chromium via Playwright) untuk registrasi sintetis, editor 2D dan pratinjau 3D, desktop dan ponsel.
// Jalankan: npm i --no-save playwright && npx playwright install chromium && node --test tests/e2e/
import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, devices } from 'playwright';
import { startServer } from '../../scripts/serve.mjs';

// PNG sintetis (artwork uji) tanpa dependensi.
function png(w, h) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 4 + 1) + 1 + x * 4; raw[i] = x < w / 2 ? 0x25 : 0xf4; raw[i + 1] = x < w / 2 ? 0x18 : 0x6b; raw[i + 2] = x < w / 2 ? 0xae : 0x35; raw[i + 3] = 255; }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const pngSize = buf => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) });

const dir = mkdtempSync(join(tmpdir(), 'ts05-e2e-'));
const artwork = join(dir, 'logo-uji.png'); writeFileSync(artwork, png(400, 200));
const svgFile = join(dir, 'bahaya.svg'); writeFileSync(svgFile, '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

let server, browser, base;
test.before(async () => {
  server = await startServer(0); base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
});
test.after(async () => { await browser?.close(); server?.close(); });

async function register(page) {
  await page.goto(base + '/studio/index.html');
  await page.fill('#full_name', 'Uji Sintetis');
  await page.fill('#whatsapp', '081200000001');
  await page.fill('#city', 'Kab. Magelang');
  await page.fill('#province', 'Jawa Tengah');
  await page.check('input[name=group][value=organisasi]');
  await page.selectOption('#consumer_type', 'Kelompok KKN');
  await page.fill('#org_name', 'KKN Uji 01');
  await page.fill('#org_role', 'Ketua');
  await page.selectOption('#acquisition_source', 'Instagram');
  await page.check('#consent_service');
  await page.click('button[type=submit]');
  await page.getByText('Simulasikan pesan WhatsApp masuk (UJI)').click();
  await page.waitForURL('**/studio/editor.html', { timeout: 15000 });
  await page.locator('[data-app]').waitFor({ state: 'visible' });
}

for (const [label, ctxOpts] of [['desktop', { viewport: { width: 1366, height: 900 } }], ['ponsel', { ...devices['Pixel 7'] }]]) {
  test(`registrasi, editor 2D, simpan, unduh bertanda air (${label})`, async () => {
    const ctx = await browser.newContext({ ...ctxOpts, acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/studio/editor.html');
    assert.equal(await page.locator('[data-gate]').isVisible(), true, 'editor tertutup tanpa verifikasi');
    await register(page);

    // Unggahan berbahaya ditolak, artwork PNG diterima.
    await page.setInputFiles('#upload', svgFile);
    await assert.doesNotReject(page.locator('[data-upload-err]', { hasText: /tidak/ }).waitFor());
    await page.setInputFiles('#upload', artwork);
    await page.locator('[data-layers] button', { hasText: 'Artwork' }).waitFor();

    // Teks, warna, rotasi, layer, undo/redo.
    await page.click('[data-add=text]');
    await page.locator('[data-layers] button', { hasText: 'Teks' }).waitFor();
    await page.locator('#p-color').fill('#f46b35');
    await page.locator('#p-rot').evaluate(el => { el.value = '30'; el.dispatchEvent(new Event('change')); });
    await page.click('[data-act=down]');
    const order = await page.locator('[data-layers] button').allTextContents();
    assert.match(order[0], /Artwork/); // teks diturunkan ke bawah artwork
    await page.click('[data-act=undo]');
    assert.match((await page.locator('[data-layers] button').allTextContents())[0], /Teks/);
    await page.click('[data-act=redo]');
    await page.locator('.swatch').nth(3).click(); // warna produk uji

    await page.click('[data-act=save]');
    await page.locator('[data-save-state]', { hasText: 'Tersimpan' }).waitFor();

    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=download]')]);
    const file = join(dir, `${label}-2d.png`); await dl.saveAs(file);
    const size = pngSize(readFileSync(file));
    assert.deepEqual(size, { w: 2400, h: 2400 }, 'ekspor resolusi tinggi');
    // Watermark: piksel pada area kosong tidak sama persis dengan latar (ada teks watermark tersebar).
    const marked = await page.evaluate(async src => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, 300).data; const seen = new Set();
      for (let i = 0; i < d.length; i += 4 * 97) seen.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
      return seen.size;
    }, 'data:image/png;base64,' + readFileSync(file).toString('base64'));
    assert.ok(marked > 3, 'pola watermark terlihat pada latar');

    await page.goto(base + '/akun.html');
    await page.locator('#projects .card').first().waitFor();
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('pratinjau 3D: GLB dimuat, sudut pandang, ekspor bertanda air', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await register(page);
  await page.selectOption('#product', 'mug');
  await page.setInputFiles('#upload', artwork);
  await page.locator('[data-layers] button', { hasText: 'Artwork' }).waitFor();
  await page.click('[data-act=toggle3d]');
  await page.locator('[data-3d-canvas] canvas').waitFor();
  await page.waitForTimeout(1500);
  const note = await page.locator('[data-3d-note]').textContent();
  assert.match(note, /Model 3D sintetis/, note);
  for (const v of ['samping', 'belakang', 'miring', 'depan']) await page.click(`[data-view3d=${v}]`);
  await page.click('[data-zoom="0.85"]');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act3d=download]')]);
  const file = join(dir, '3d.png'); await dl.saveAs(file);
  const size = pngSize(readFileSync(file));
  assert.equal(size.w, 2048);
  await page.click('[data-act3d=close]');
  assert.equal(await page.locator('.stage-wrap').isVisible(), true);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('tanpa WebGL editor tetap 2D', async () => {
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => { HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, { apply(t, self, args) { return /webgl/.test(args[0]) ? null : Reflect.apply(t, self, args); } }); });
  const page = await ctx.newPage();
  await register(page);
  await page.selectOption('#product', 'pin');
  await page.click('[data-act=toggle3d]');
  await page.locator('[data-3d-note]', { hasText: 'tidak mendukung' }).waitFor();
  await ctx.close();
});

test('admin: ubah area cetak dan QC sintetis ditolak', async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(base + '/admin/index.html');
  await page.locator('[data-products] tr').first().waitFor();
  await page.locator('[data-products] tr', { hasText: 'ID Card' }).getByRole('button', { name: 'Kelola' }).click();
  await page.check('#f-approve');
  await page.click('[data-apply]');
  await page.locator('[data-msg]', { hasText: /QC|sintetis/ }).waitFor();
  await ctx.close();
});
