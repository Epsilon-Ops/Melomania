// Réglages persistants (thème, police, anneaux, fondus, égaliseur, accueil...).
// Stockés à part de la bibliothèque : ils ne sont pas inclus dans les sauvegardes.

const KEY = 'melomania:settings';

export const THEMES = [
  { id: 'dark', label: 'Nuit' },
  { id: 'light', label: 'Jour' },
  { id: 'autumn', label: 'Automne' },
  { id: 'ocean', label: 'Océan' },
  { id: 'sakura', label: 'Sakura' },
  { id: 'synthwave', label: 'Synthwave' },
  { id: 'winter', label: 'Hiver' },
  { id: 'hell', label: 'Braise' },
];

export const FONTS = [
  { id: 'outfit', label: 'Outfit (défaut)' },
  { id: 'rounded', label: 'Arrondie' },
  { id: 'serif', label: 'Élégante' },
  { id: 'mono', label: 'Technique' },
];

export const RINGS = [
  { id: 'off', label: 'Aucun' },
  { id: 'pulse', label: 'Pulsation' },
  { id: 'spectrum', label: 'Spectre' },
  { id: 'dots', label: 'Points' },
];

export const HOME_SECTIONS = [
  { id: 'discover', label: 'Découverte aléatoire' },
  { id: 'recent', label: 'Reprendre (écoutés)' },
  { id: 'recentFav', label: 'Favoris récents' },
  { id: 'favorites', label: 'Favoris' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'folders', label: 'Dossiers' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artistes' },
  { id: 'moods', label: 'Humeurs' },
  { id: 'added', label: 'Ajoutés récemment' },
];

const DEFAULTS = {
  theme: 'dark',
  font: 'outfit',
  rings: 'pulse',
  visualizer: 'bars',
  crossfade: 0,
  fadeIn: 0,
  fadeOut: 0,
  eqOn: false,
  eqBands: [0, 0, 0, 0, 0],
  eqBass: 0,
  eqPreset: 'flat',
  homeOrder: HOME_SECTIONS.map((s) => s.id),
  homeHidden: [],
  showHidden: false,
};

let state = load();
const subs = new Set();

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}

export const getSettings = () => state;

export function setSettings(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* stockage plein : on garde le réglage en mémoire */
  }
  subs.forEach((fn) => fn());
}

export function subscribeSettings(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

// Applique le thème, la police et l'anneau sur <html> (lu par les feuilles de style).
export function applySettingsToDocument(s = state) {
  const root = document.documentElement;
  root.dataset.theme = s.theme;
  root.dataset.font = s.font;
  root.dataset.rings = s.rings;
  root.style.colorScheme = s.theme === 'light' ? 'light' : 'dark';
}
