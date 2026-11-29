// Règles de compatibilité entre deux titres (BPM et roue de Camelot)

// BPM compatibles si égaux, au double ou à la moitié, à 8 % près
const bpmOk = (x, y) => {
  if (!x || !y) return true;
  const r = x / y;
  const near = (t) => Math.abs(r - t) / t <= 0.08;
  return near(1) || near(2) || near(0.5);
};

// Camelot : même numéro, ou numéro voisin (±1, avec 12 → 1) dans la même lettre
const camelotOk = (a, b) => {
  if (!a || !b) return true;
  if (a === b) return true;
  const na = parseInt(a, 10);
  const nb = parseInt(b, 10);
  const la = a.slice(-1);
  const lb = b.slice(-1);
  if (la === lb) {
    const d = Math.abs(na - nb);
    return d === 1 || d === 11;
  }
  return na === nb;
};

export const compatible = (a, b) => bpmOk(a?.bpm, b?.bpm) && camelotOk(a?.camelot, b?.camelot);

// Pour caler le tempo : le titre entrant est accéléré ou ralenti vers le tempo sortant (±10 % max)
export function rateFor(out, inc, mode) {
  if (mode !== 'crossonority' && mode !== 'dj') return 1;
  if (!out?.bpm || !inc?.bpm) return 1;
  let r = out.bpm / inc.bpm;
  while (r > 1.5) r /= 2;
  while (r < 0.75) r *= 2;
  return Math.abs(r - 1) <= 0.1 ? r : 1;
}

export const moveItem = (list, from, to) => {
  const c = [...list];
  const [m] = c.splice(from, 1);
  c.splice(to, 0, m);
  return c;
};
