// Extrait 4 couleurs dominantes d'une pochette, et une image 24×24 pour le fond flou
// (agrandie par le navigateur : le flou est lissé sans filtre CSS, donc sans coût en FPS).
const FALLBACK = ['#2fd3ff', '#b38cff', '#ff7ad9', '#ffe08a'];

export async function paletteOf(blob) {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }

  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, 24, 24);
  const d = ctx.getImageData(0, 0, 24, 24).data;

  const buckets = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const light = (max + min) / 510;
    if (light < 0.15 || light > 0.9) continue;
    const sat = max ? (max - min) / max : 0;
    const w = 0.2 + sat;
    const key = [r >> 5, g >> 5, b >> 5].join(',');
    const o = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    o.n += w;
    o.r += r * w;
    o.g += g * w;
    o.b += b * w;
    buckets.set(key, o);
  }

  const list = [...buckets.values()].sort((p, q) => q.n - p.n);
  const avg = (o) => [o.r / o.n, o.g / o.n, o.b / o.n];
  const dist = (p, q) => {
    const a = avg(p);
    const b = avg(q);
    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  };
  const toHex = (o) =>
    '#' + avg(o).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

  // Couleurs suffisamment différentes les unes des autres, dans l'ordre de dominance
  const picks = [];
  for (const o of list) {
    if (picks.every((p) => dist(p, o) > 60)) picks.push(o);
    if (picks.length === 4) break;
  }
  const colors = picks.map(toHex);
  while (colors.length < 4) colors.push(colors[colors.length - 1] ?? FALLBACK[colors.length]);

  return { colors, bg: c.toDataURL('image/png') };
}
