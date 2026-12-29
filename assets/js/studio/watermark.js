// Tata letak watermark: pola diagonal berulang yang terlihat jelas tetapi tidak menutupi seluruh desain,
// ditambah label sudut. Watermark tidak dijamin mustahil dihapus.
export function watermarkLayout(width, height, { text = 'TS PROJECTX · PREVIEW' } = {}) {
  if (!(width > 0 && height > 0)) throw new Error('Ukuran kanvas tidak valid');
  const base = Math.max(width, height);
  const fontSize = Math.max(14, Math.round(base * 0.032));
  const stepX = Math.round(fontSize * text.length * 0.62 + fontSize * 3);
  const stepY = Math.round(fontSize * 5.5);
  const tiles = [];
  const reach = Math.ceil(Math.hypot(width, height));
  for (let y = -reach; y < reach; y += stepY) {
    const shift = (Math.round(y / stepY) % 2) * (stepX / 2);
    for (let x = -reach; x < reach; x += stepX) tiles.push({ x: x + shift, y });
  }
  return {
    text, fontSize, angle: -30, opacity: 0.16, tiles,
    corner: { text: 'Preview TS PROJECTX — bukan file produksi', fontSize: Math.max(12, Math.round(base * 0.02)), x: Math.round(base * 0.02), y: height - Math.round(base * 0.02) }
  };
}

// Menggambar watermark ke CanvasRenderingContext2D (dipakai saat ekspor).
export function drawWatermark(ctx, width, height, opts) {
  const l = watermarkLayout(width, height, opts);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(l.angle * Math.PI / 180);
  ctx.translate(-width / 2, -height / 2);
  ctx.globalAlpha = l.opacity;
  ctx.fillStyle = '#2518AE';
  ctx.font = `700 ${l.fontSize}px Montserrat, sans-serif`;
  ctx.textBaseline = 'middle';
  for (const t of l.tiles) ctx.fillText(l.text, t.x, t.y);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.font = `600 ${l.corner.fontSize}px Poppins, sans-serif`;
  const w = ctx.measureText(l.corner.text).width;
  const pad = Math.round(l.corner.fontSize * 0.6);
  ctx.fillStyle = '#F6F4E9';
  ctx.fillRect(l.corner.x - pad, l.corner.y - l.corner.fontSize - pad, w + pad * 2, l.corner.fontSize + pad * 2);
  ctx.fillStyle = '#16151F';
  ctx.textBaseline = 'bottom';
  ctx.fillText(l.corner.text, l.corner.x, l.corner.y);
  ctx.restore();
  return l;
}
