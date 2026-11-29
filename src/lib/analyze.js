// Analyse d'un titre : BPM (autocorrélation de l'énergie) et tonalité (chroma + profils de Krumhansl).
// Calcul sur 60 secondes au milieu du titre, en mono, décimé à ~11 kHz.
const KRUM_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const KRUM_MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const CAM_MAJ = [8, 3, 10, 5, 12, 7, 2, 9, 4, 11, 6, 1]; // indexé par tonique (C = 0)
const CAM_MIN = [5, 12, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Puissance d'une fréquence (algorithme de Goertzel)
function goertzel(x, f, fs) {
  const w = (2 * Math.PI * f) / fs;
  const c = 2 * Math.cos(w);
  let s1 = 0;
  let s2 = 0;
  for (let i = 0; i < x.length; i++) {
    const s = x[i] + c * s1 - s2;
    s2 = s1;
    s1 = s;
  }
  return Math.abs(s1 * s1 + s2 * s2 - c * s1 * s2);
}

function pearson(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  return num / (Math.sqrt(dx * dy) || 1);
}

export async function analyzeTrack(file) {
  const arr = await file.arrayBuffer();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ac = new Ctx();
  let buf;
  try {
    buf = await ac.decodeAudioData(arr);
  } finally {
    ac.close?.();
  }

  const sr = buf.sampleRate;
  const winLen = Math.min(buf.duration, 60);
  const startSec = Math.max(0, buf.duration / 2 - winLen / 2);
  const dec = Math.max(1, Math.floor(sr / 11025));
  const fs = sr / dec;
  const s0 = Math.floor(startSec * sr);
  const n = Math.min(Math.floor((buf.length - s0) / dec), Math.floor(winLen * fs));
  const L = buf.getChannelData(0);
  const R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;

  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    const b = s0 + i * dec;
    for (let k = 0; k < dec; k++) acc += L[b + k] + R[b + k];
    x[i] = acc / (2 * dec);
  }

  // BPM : enveloppe ~100 images/s, montée de l'énergie, autocorrélation sur 70-180 BPM
  const hop = Math.max(1, Math.round(fs / 100));
  const frames = Math.floor(n / hop);
  const env = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let a = 0;
    const b = f * hop;
    for (let k = 0; k < hop; k++) a += Math.abs(x[b + k]);
    env[f] = a / hop;
  }
  const onset = new Float32Array(frames);
  for (let f = 1; f < frames; f++) onset[f] = Math.max(0, env[f] - env[f - 1]);

  const fps = fs / hop;
  const minLag = Math.floor((fps * 60) / 180);
  const maxLag = Math.ceil((fps * 60) / 70);
  const ac2 = {};
  let best = 0;
  let bestLag = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let s = 0;
    for (let f = lag; f < frames; f++) s += onset[f] * onset[f - lag];
    ac2[lag] = s;
    if (s > best) {
      best = s;
      bestLag = lag;
    }
  }
  let bpm = null;
  if (bestLag) {
    const y0 = ac2[bestLag - 1] ?? 0;
    const y1 = ac2[bestLag];
    const y2 = ac2[bestLag + 1] ?? 0;
    const d = y0 - 2 * y1 + y2;
    const off = d ? (0.5 * (y0 - y2)) / d : 0;
    bpm = (60 * fps) / (bestLag + off);
    while (bpm < 70) bpm *= 2;
    while (bpm > 180) bpm /= 2;
    bpm = Math.round(bpm * 10) / 10;
  }

  // Tonalité : énergie de chaque note (C3 à B4) ramenée à sa classe de hauteur
  const chroma = new Array(12).fill(0);
  for (let m = 48; m <= 71; m++) {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    chroma[m % 12] += goertzel(x, f, fs);
  }
  let key = null;
  let camelot = null;
  if (chroma.some((v) => v > 0)) {
    let bestScore = -Infinity;
    let pick = null;
    for (let root = 0; root < 12; root++) {
      for (const mode of [0, 1]) {
        const prof = mode ? KRUM_MIN : KRUM_MAJ;
        const rotated = prof.map((_, i) => chroma[(root + i) % 12]);
        const score = pearson(rotated, prof);
        if (score > bestScore) {
          bestScore = score;
          pick = { root, mode };
        }
      }
    }
    key = `${NAMES[pick.root]} ${pick.mode ? 'min' : 'maj'}`;
    const num = pick.mode ? CAM_MIN[pick.root] : CAM_MAJ[pick.root];
    camelot = `${num}${pick.mode ? 'A' : 'B'}`;
  }

  return { bpm, key, camelot, analyzedAt: Date.now() };
}
