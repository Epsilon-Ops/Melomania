export const SKIP = 15;

export const PALETTE = ['#FF4FD8', '#00E5FF', '#FFE14D', '#7CFF6B', '#A78BFF', '#FF8A4C', '#4D7CFF', '#FF5E6C'];

export const DEFAULT_MOODS = [
  { id: 'focus', label: 'Concentration', color: '#00E5FF', icon: 'brain' },
  { id: 'chill', label: 'Détente', color: '#7CFF6B', icon: 'leaf' },
  { id: 'fete', label: 'Fête', color: '#FF4FD8', icon: 'party' },
  { id: 'energie', label: 'Énergie', color: '#FFE14D', icon: 'bolt' },
  { id: 'nostalgie', label: 'Nostalgie', color: '#A78BFF', icon: 'sun' },
  { id: 'sommeil', label: 'Sommeil', color: '#4D7CFF', icon: 'moon' },
];

export const FILE_ACCEPT =
  'audio/*,video/*,.mp3,.mp4,.mpa,.mpeg,.mpg,.m4a,.m4v,.aac,.wav,.ogg,.opus,.flac,.wma,.webm,.mov';

export const uid = (prefix) =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const hashStr = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const hueFor = (id) => PALETTE[hashStr(id) % PALETTE.length];

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return h ? `${h}:${m.toString().padStart(2, '0')}:${s}` : `${m}:${s}`;
}

export function formatTotal(seconds) {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

const MEDIA_EXT = /\.(mp3|mp2|mpa|mpeg|mpg|m4a|m4v|mp4|aac|wav|ogg|oga|opus|flac|wma|aiff?|webm|mov)$/i;
const VIDEO_EXT = /\.(mp4|m4v|mov|webm)$/i;

export const isMediaFile = (file) =>
  file.type.startsWith('audio/') || file.type.startsWith('video/') || MEDIA_EXT.test(file.name);

export const isVideoFile = (file) => file.type.startsWith('video/') || VIDEO_EXT.test(file.name);

export const isImageFile = (file) => file.type.startsWith('image/');

// Identifiant d'un lien YouTube (watch, youtu.be, shorts, embed, live).
export function parseYouTubeId(input) {
  try {
    const raw = input.trim();
    const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (host.endsWith('youtube.com')) {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else {
        const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
        id = m ? m[2] : null;
      }
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// ---- Dossiers (arborescence) ----

export function descendantsOf(items, id) {
  const out = [id];
  for (let i = 0; i < out.length; i++) {
    items.forEach((f) => {
      if (f.parentId === out[i] && !out.includes(f.id)) out.push(f.id);
    });
  }
  return out;
}

export function pathOf(items, id) {
  const path = [];
  let cur = items.find((f) => f.id === id);
  let guard = 0;
  while (cur && guard++ < 50) {
    path.unshift(cur);
    cur = items.find((f) => f.id === cur.parentId);
  }
  return path;
}

// Déplace un élément d'une position à une autre dans un tableau (copie).
export function moveItem(arr, from, to) {
  const copy = [...arr];
  if (from < 0 || from >= copy.length) return copy;
  const [item] = copy.splice(from, 1);
  copy.splice(Math.max(0, Math.min(copy.length, to)), 0, item);
  return copy;
}

// ---- Tri des titres ----

export const SORTS = [
  { id: 'recent', label: 'Récents' },
  { id: 'title', label: 'Titre' },
  { id: 'artist', label: 'Artiste' },
  { id: 'album', label: 'Album' },
  { id: 'duration', label: 'Durée' },
  { id: 'custom', label: 'Perso' },
];

export function sortTracks(list, key, customOrder = []) {
  const arr = [...list];
  const byText = (f) => (a, b) => (f(a) || '').localeCompare(f(b) || '', 'fr', { sensitivity: 'base' });
  switch (key) {
    case 'title':
      return arr.sort(byText((t) => t.title));
    case 'artist':
      return arr.sort((a, b) => byText((t) => t.artists)(a, b) || byText((t) => t.title)(a, b));
    case 'album':
      return arr.sort((a, b) => byText((t) => t.album)(a, b) || byText((t) => t.title)(a, b));
    case 'duration':
      return arr.sort((a, b) => (a.duration || 0) - (b.duration || 0));
    case 'custom': {
      const rank = new Map(customOrder.map((id, i) => [id, i]));
      return arr.sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9) || (a.addedAt ?? 0) - (b.addedAt ?? 0));
    }
    default:
      return arr.sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0));
  }
}

export const uniqSorted = (values) =>
  [...new Set(values.filter(Boolean).map((v) => v.trim()))].sort((a, b) => a.localeCompare(b, 'fr'));

// ---- Recherche : mots-clés libres, #tag, @artiste, genre:, album: ----

export function parseQuery(q) {
  return q
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      if (tok.startsWith('#') && tok.length > 1) return { kind: 'tag', value: tok.slice(1).toLowerCase() };
      if (tok.startsWith('@') && tok.length > 1) return { kind: 'artist', value: tok.slice(1).toLowerCase() };
      const m = tok.match(/^(genre|album|tag|artiste):(.+)$/i);
      if (m) {
        const k = m[1].toLowerCase();
        const kind = k === 'artiste' ? 'artist' : k;
        return { kind, value: m[2].toLowerCase() };
      }
      return { kind: 'text', value: tok.toLowerCase() };
    });
}

export function matchTrack(t, tokens) {
  const lyrics = (t.lyrics?.lines ?? []).map((l) => l.text).join(' ');
  return tokens.every((tk) => {
    switch (tk.kind) {
      case 'tag':
        return (t.tags ?? []).some((x) => x.toLowerCase().includes(tk.value));
      case 'artist':
        return t.artists.toLowerCase().includes(tk.value);
      case 'genre':
        return (t.genre || '').toLowerCase().includes(tk.value);
      case 'album':
        return (t.album || '').toLowerCase().includes(tk.value);
      default: {
        const hay = [t.title, t.artists, t.album, t.genre, ...(t.tags ?? []), lyrics].join(' ').toLowerCase();
        return hay.includes(tk.value);
      }
    }
  });
}
