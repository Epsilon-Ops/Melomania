import { parseBlob } from 'music-metadata-browser';

const AUDIO = ['mp3', 'm4a', 'aac', 'flac', 'wav', 'ogg', 'oga', 'opus', 'wma', 'aiff', 'aif', 'ape', 'alac', 'mka', 'weba', 'mp2', 'amr'];
const VIDEO = ['mp4', 'm4v', 'mov', 'webm', 'ogv', 'mkv', 'avi', 'wmv', 'flv', 'mpg', 'mpeg', '3gp', '3g2', 'ts', 'mts', 'm2ts', 'vob', 'divx', 'asf', 'f4v', 'rmvb'];

// Attribut accept des sélecteurs de fichiers : audio, vidéo et toutes les extensions connues
export const ACCEPT = ['audio/*', 'video/*', ...[...AUDIO, ...VIDEO].map((e) => `.${e}`)].join(',');

// Essaie d'ouvrir le fichier avec le lecteur du navigateur (audio ou vidéo, n'importe quel conteneur).
// Renvoie null si le navigateur ne sait pas le lire (ex. codec non supporté).
// Pour une vidéo, capture aussi une image de la scène (pochette de remplacement).
export function probeMedia(file) {
  return new Promise((resolve) => {
    const el = document.createElement('video'); // lit aussi l'audio seul
    el.preload = 'metadata';
    el.muted = true;
    el.playsInline = true;
    const url = URL.createObjectURL(file);
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      el.removeAttribute('src');
      el.load();
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), 12000);

    el.onerror = () => finish(null);
    el.onloadedmetadata = () => {
      const duration = Number.isFinite(el.duration) ? el.duration : 0;
      if (!el.videoWidth) return finish({ duration, isVideo: false, thumb: null });

      const grab = () => {
        const c = document.createElement('canvas');
        c.width = 320;
        c.height = Math.round((320 * el.videoHeight) / el.videoWidth) || 180;
        c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
        c.toBlob((b) => finish({ duration, isVideo: true, thumb: b }), 'image/jpeg', 0.8);
      };
      const t = Math.min(1, duration / 2);
      if (t > 0) {
        el.onseeked = grab;
        el.currentTime = t;
      } else {
        grab();
      }
    };
    el.src = url;
  });
}

// Construit une piste. Tags ID3/MP4/Vorbis en priorité, nom de fichier "Artiste - Titre" en repli.
export async function readTrack(file, probe = {}) {
  const base = file.name.replace(/\.[^.]+$/, '');
  const [fbArtist, fbTitle] = base.includes(' - ') ? base.split(' - ', 2) : ['', base];

  let common = {};
  let duration = probe.duration || 0;
  try {
    const meta = await parseBlob(file);
    common = meta.common || {};
    duration = meta.format?.duration || duration;
  } catch {
    // Pas de tags lisibles : on garde les valeurs de repli
  }

  const pic = common.picture?.[0];
  const names =
    common.artists?.length ? common.artists : common.artist ? [common.artist] : fbArtist ? [fbArtist] : [];

  return {
    id: crypto.randomUUID(),
    fileName: file.name,
    file,
    kind: probe.isVideo ? 'video' : 'audio',
    size: file.size,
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
    cover: pic ? new Blob([pic.data], { type: pic.format || 'image/jpeg' }) : probe.thumb ?? null,
    favorite: false,
    addedAt: Date.now(),
  };
}
