// Graphe Web Audio, créé seulement si le mode DJ ou le visualiseur est actif.
// Chaîne : élément audio → égaliseur (basses) → niveau (fondu) → analyseur → haut-parleur.
let ctx = null;
let analyser = null;
let slots = null;
let ready = false;

export function ensureGraph(els) {
  if (ready) return true;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return false;
  try {
    ctx = new Ctx();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    analyser.connect(ctx.destination);
    slots = els.map((el) => {
      el.volume = 1;
      const src = ctx.createMediaElementSource(el);
      const eq = ctx.createBiquadFilter();
      eq.type = 'lowshelf';
      eq.frequency.value = 180;
      eq.gain.value = 0;
      const gain = ctx.createGain();
      src.connect(eq);
      eq.connect(gain);
      gain.connect(analyser);
      return { eq, gain };
    });
    ready = true;
    return true;
  } catch {
    return false;
  }
}

export const graphReady = () => ready;
export const getAnalyser = () => (ready ? analyser : null);

export function resumeAudio() {
  ctx?.resume?.();
}

// Niveau d'un élément : via le graphe si actif, sinon directement sur l'élément
export function setLevel(slot, el, v) {
  const level = Math.min(1, Math.max(0, v));
  if (ready) {
    slots[slot].gain.gain.value = level;
    el.volume = 1;
  } else {
    el.volume = level;
  }
}

// Basses d'un élément en dB (utilisé par le mode DJ pour couper les basses pendant le mix)
export function setBass(slot, db) {
  if (ready) slots[slot].eq.gain.value = db;
}
