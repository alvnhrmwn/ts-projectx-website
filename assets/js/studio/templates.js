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
    printArea: { kind: 'rect', x: 280, y: 240, w: 440, h: 664 }
  },
  tag: {
    views: ['depan', 'belakang'],
    body: { kind: 'rect', x: 280, y: 260, w: 440, h: 560, r: 60 },
    hardware: [{ kind: 'ring', x: 500, y: 190, r: 70, stroke: 12 }],
    printArea: { kind: 'rect', x: 315, y: 300, w: 370, h: 485 },
    gloss: true
  },
  // Produk silinder: area cetak dibuka menjadi persegi panjang lebar (membungkus badan di 3D).
  'wrap-mug': {
    views: ['depan'],
    body: { kind: 'rect', x: 60, y: 330, w: 880, h: 340, r: 20 },
    hardware: [],
    printArea: { kind: 'rect', x: 80, y: 380, w: 840, h: 240 },
    unrolled: true
  },
  'wrap-tumbler': {
    views: ['depan'],
    body: { kind: 'rect', x: 120, y: 310, w: 760, h: 380, r: 20 },
    hardware: [],
    printArea: { kind: 'rect', x: 150, y: 355, w: 700, h: 290 },
    unrolled: true
  },
  round: {
    views: ['depan'],
    body: { kind: 'circle', x: 500, y: 500, r: 330 },
    hardware: [],
    printArea: { kind: 'circle', x: 500, y: 500, r: 300 },
    gloss: true
  }
};

// Status yang boleh dibuka editor. 'foto-belum-qc' = template dari foto master Owner yang belum lulus QC.
export const EDITABLE_STATUSES = ['sintetis-uji', 'foto-belum-qc', 'aktif'];
export const FULL_STAGE = { kind: 'rect', x: 0, y: 0, w: STAGE_SIZE, h: STAGE_SIZE, r: 0 };

export function templateFor(product) {
  const t = product?.template;
  if (!t || !EDITABLE_STATUSES.includes(t.status) || t.active === false) return null;
  // Template foto: foto master per sisi (PNG berlatar transparan disarankan) memenuhi kanvas, area cetak dari admin.
  if (t.photo && t.printArea) return { views: Object.keys(t.photo), body: FULL_STAGE, hardware: [], printArea: t.printArea, photo: t.photo };
  const base = SYNTHETIC_TEMPLATES[t.shape];
  if (!base) return null;
  // Area cetak dari admin (data/products.json) menggantikan bawaan template.
  return t.printArea ? { ...base, printArea: t.printArea } : base;
}

// Apakah titik pusat objek berada di dalam area cetak (dipakai untuk peringatan di luar area cetak).
export function insidePrintArea(area, x, y) {
  if (area.kind === 'circle') return Math.hypot(x - area.x, y - area.y) <= area.r;
  return x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h;
}
