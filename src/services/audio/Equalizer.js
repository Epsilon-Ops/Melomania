// Égaliseur 5 bandes + booster de basses, construit avec la Web Audio API.
// Chaque bande est un filtre « peaking » ; le booster est un filtre « lowshelf ».

export const BANDS = [60, 230, 910, 3600, 14000];
export const BASS_FREQ = 100;

export const PRESETS = {
  flat: { label: 'Neutre', bands: [0, 0, 0, 0, 0], bass: 0 },
  bass: { label: 'Basses', bands: [6, 4, 0, -1, -2], bass: 6 },
  pop: { label: 'Pop', bands: [-1, 2, 4, 2, -1], bass: 0 },
  rock: { label: 'Rock', bands: [4, 2, -1, 2, 4], bass: 2 },
  jazz: { label: 'Jazz', bands: [3, 1, -1, 2, 3], bass: 1 },
  vocal: { label: 'Voix', bands: [-2, 0, 4, 4, 1], bass: 0 },
  electro: { label: 'Électro', bands: [5, 3, 0, 2, 4], bass: 4 },
  soiree: { label: 'Soirée', bands: [4, 3, 1, 2, 3], bass: 3 },
};

// Crée la chaîne de filtres : entrée → booster → bandes → sortie.
export function createChain(ctx) {
  const bass = ctx.createBiquadFilter();
  bass.type = 'lowshelf';
  bass.frequency.value = BASS_FREQ;
  bass.gain.value = 0;

  const bands = BANDS.map((f) => {
    const b = ctx.createBiquadFilter();
    b.type = 'peaking';
    b.frequency.value = f;
    b.Q.value = 1.1;
    b.gain.value = 0;
    return b;
  });

  bass.connect(bands[0]);
  bands.slice(0, -1).forEach((b, i) => b.connect(bands[i + 1]));

  return {
    input: bass,
    output: bands[bands.length - 1],
    setBand(i, db) {
      if (bands[i]) bands[i].gain.setTargetAtTime(db, ctx.currentTime, 0.02);
    },
    setBass(db) {
      bass.gain.setTargetAtTime(db, ctx.currentTime, 0.02);
    },
  };
}
