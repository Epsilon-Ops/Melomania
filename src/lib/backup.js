import { getAllTracks, getAllCovers, saveCover, putPending } from './db';

// Réglages et structure de la bibliothèque (pas les fichiers audio : trop lourds)
const KEYS = ['mp.artists', 'mp.folders', 'mp.playlists', 'mp.settings', 'mp.resume', 'mp.session'];

const toDataURL = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
const fromDataURL = (url) => fetch(url).then((r) => r.blob());

export async function exportBackup() {
  const tracks = await getAllTracks();
  const covers = await getAllCovers();
  const out = { app: 'melomania', version: 1, exportedAt: Date.now(), data: {}, tracks: [], covers: [] };
  for (const k of KEYS) {
    const raw = localStorage.getItem(k);
    out.data[k] = raw ? JSON.parse(raw) : null;
  }
  for (const t of tracks) {
    const { file, cover, ...meta } = t;
    out.tracks.push({
      ...meta,
      size: file?.size ?? t.size ?? null,
      cover: cover ? await toDataURL(cover) : null,
    });
  }
  for (const c of covers) out.covers.push({ id: c.id, addedAt: c.addedAt, data: await toDataURL(c.blob) });
  return new Blob([JSON.stringify(out)], { type: 'application/json' });
}

// Restaure la structure tout de suite ; les titres attendent que leurs fichiers soient réimportés
export async function importBackup(file) {
  const data = JSON.parse(await file.text());
  if (data?.app !== 'melomania') throw new Error('Ce fichier n’est pas une sauvegarde Melomania.');

  for (const k of KEYS) {
    if (data.data?.[k] != null) localStorage.setItem(k, JSON.stringify(data.data[k]));
  }
  for (const c of data.covers ?? []) {
    await saveCover({ id: c.id, addedAt: c.addedAt, blob: await fromDataURL(c.data) });
  }
  for (const t of data.tracks ?? []) {
    const { cover, ...meta } = t;
    await putPending({
      key: `${t.fileName}|${t.size}`,
      ...meta,
      cover: cover ? await fromDataURL(cover) : null,
    });
  }
}
