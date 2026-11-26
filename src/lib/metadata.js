import { parseBlob } from 'music-metadata-browser';

// Construit une piste à partir d'un fichier audio.
// Tags ID3/MP4/Vorbis en priorité, nom de fichier "Artiste - Titre.mp3" en repli.
// Les artistes sont renvoyés sous forme de noms (artistNames) : la bibliothèque
// les convertit ensuite en identifiants.
export async function readTrack(file) {
  const base = file.name.replace(/\.[^.]+$/, '');
  const [fbArtist, fbTitle] = base.includes(' - ') ? base.split(' - ', 2) : ['', base];

  let common = {};
  let duration = 0;
  try {
    const meta = await parseBlob(file);
    common = meta.common || {};
    duration = meta.format?.duration || 0;
  } catch {
    // Fichier non lisible par le parseur : on garde les valeurs de repli
  }

  const pic = common.picture?.[0];
  const names =
    common.artists?.length ? common.artists : common.artist ? [common.artist] : fbArtist ? [fbArtist] : [];

  return {
    id: crypto.randomUUID(),
    fileName: file.name,
    file,
    title: common.title || fbTitle.trim(),
    artistNames: names,
    artistIds: [],
    tags: [],
    folderId: null,
    album: common.album || '',
    genre: common.genre?.[0] || '',
    year: common.year ? String(common.year) : '',
    trackNo: common.track?.no ?? null,
    duration,
    cover: pic ? new Blob([pic.data], { type: pic.format || 'image/jpeg' }) : null,
    favorite: false,
    addedAt: Date.now(),
  };
}
