// Template SINTETIS untuk uji editor. Bentuk dan area cetak ini bukan ukuran atau spesifikasi resmi TS.
// Template resmi menggantikan modul ini setelah Owner menyerahkan foto master, masking, area cetak dan dimensi.
// Koordinat dalam ruang logis 1000 x 1000.
export const STAGE_SIZE = 1000;

// Warna untuk visualisasi uji saja (palet brand + netral). Pilihan warna produk resmi menunggu data Owner.
export const TEST_COLORS = ['#F6F4E9', '#FFFFFF', '#16151F', '#2518AE', '#24B8BE', '#C9F747', '#F46B35'];

export const SYNTHETIC_TEMPLATES = {
  strap: {
    views: ['depan'],
    body: { kind: 'rect', x: 420, y: 30, w: 160, h: 860, r: 10 },
    hardware: [{ kind: 'ring', x: 500, y: 930, r: 42, stroke: 14 }],
    printArea: { kind: 'rect', x: 436, y: 70, w: 128, h: 790 }
  },
  card: {
    views: ['depan', 'belakang'],
    body: { kind: 'rect', x: 230, y: 150, w: 540, h: 780, r: 34 },
    hardware: [{ kind: 'slot', x: 440, y: 185, w: 120, h: 22 }],
    printArea: { kind: 'rect', x: 262, y: 230, w: 476, h: 668 }
  },
  tag: {
    views: ['depan', 'belakang'],
    body: { kind: 'rect', x: 280, y: 260, w: 440, h: 560, r: 60 },
    hardware: [{ kind: 'ring', x: 500, y: 190, r: 70, stroke: 12 }],
    printArea: { kind: 'rect', x: 310, y: 300, w: 380, h: 490 },
    gloss: true
  },
  round: {
    views: ['depan'],
    body: { kind: 'circle', x: 500, y: 500, r: 330 },
    hardware: [],
    printArea: { kind: 'circle', x: 500, y: 500, r: 300 },
    gloss: true
  }
};

export function templateFor(product) {
  if (product?.template?.status !== 'sintetis-uji') return null;
  return SYNTHETIC_TEMPLATES[product.template.shape] || null;
}

// Apakah titik pusat objek berada di dalam area cetak (dipakai untuk peringatan di luar area cetak).
export function insidePrintArea(area, x, y) {
  if (area.kind === 'circle') return Math.hypot(x - area.x, y - area.y) <= area.r;
  return x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h;
}
