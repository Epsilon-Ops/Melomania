// Tris disponibles. Les clés doivent correspondre aux champs des pistes.
export const SORTERS = {
  title: (a, b) => a.title.localeCompare(b.title, 'fr'),
  artist: (a, b) => (a.artist || '').localeCompare(b.artist || '', 'fr') || a.title.localeCompare(b.title, 'fr'),
  album: (a, b) => (a.album || '').localeCompare(b.album || '', 'fr') || (a.trackNo ?? 0) - (b.trackNo ?? 0),
  duration: (a, b) => (a.duration || 0) - (b.duration || 0),
  added: (a, b) => b.addedAt - a.addedAt,
  track: (a, b) => (a.trackNo ?? 9999) - (b.trackNo ?? 9999) || a.title.localeCompare(b.title, 'fr'),
};

export const SORT_LABELS = { title: 'Titre', artist: 'Artiste', album: 'Album', duration: 'Durée', added: 'Ajout' };

export const FOLDER_SORT_LABELS = {
  manual: 'Ordre libre ⇅',
  track: 'N° de piste',
  title: 'Titre',
  artist: 'Artiste',
  added: 'Ajout',
};

// Ordre personnalisé : les titres absents de la liste d'ordre arrivent à la fin, par date d'ajout
export function applyManual(list, order = []) {
  const pos = new Map(order.map((id, i) => [id, i]));
  const far = 1e15;
  return [...list].sort((a, b) => (pos.get(a.id) ?? far) - (pos.get(b.id) ?? far) || a.addedAt - b.addedAt);
}
