import { useCallback, useEffect, useRef, useState } from 'react';
import { getAllTracks, saveTrack, deleteTrack, getAllCovers, saveCover, deleteCover, takePending } from '../lib/db';
import { readTrack, probeMedia } from '../lib/metadata';
import { DEFAULT_FOLDER_STYLE } from '../config/folders';
import { load, save } from '../lib/storage';

const KEYS = { artists: 'mp.artists', folders: 'mp.folders', playlists: 'mp.playlists' };
const AUDIO_EXT = /\.(mp3|m4a|aac|flac|wav|ogg|opus)$/i;
const uniq = (arr) => [...new Set(arr)];

export function useLibrary() {
  const [tracks, setTracks] = useState([]);
  const [artists, setArtists] = useState(() => load(KEYS.artists, []));
  const [folders, setFolders] = useState(() => load(KEYS.folders, []).map((f) => ({ parentId: null, ...f })));
  const [playlists, setPlaylists] = useState(() => load(KEYS.playlists, []));
  const [importing, setImporting] = useState(0);
  const [covers, setCovers] = useState([]); // banque de pochettes : { id, blob, addedAt }
  const [report, setReport] = useState(null); // { ok, skipped } après un import

  // Références à jour, pour les opérations asynchrones
  const tracksRef = useRef([]);
  const refs = { artists: useRef(artists), folders: useRef(folders), playlists: useRef(playlists) };
  const setters = { artists: setArtists, folders: setFolders, playlists: setPlaylists };

  const get = (kind) => refs[kind].current;
  const commit = (kind, list) => {
    refs[kind].current = list;
    setters[kind](list);
    save(KEYS[kind], list);
  };
  const setTrackList = (list) => {
    tracksRef.current = list;
    setTracks(list);
  };

  // Convertit des noms d'artistes en identifiants, en créant ceux qui manquent
  const resolveArtistIds = (names) => {
    let list = get('artists');
    const ids = [];
    for (const raw of names) {
      const name = raw.trim();
      if (!name) continue;
      let a = list.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!a) {
        a = { id: crypto.randomUUID(), name, tags: [] };
        list = [...list, a];
      }
      if (!ids.includes(a.id)) ids.push(a.id);
    }
    if (list !== get('artists')) commit('artists', list);
    return ids;
  };

  // Chargement + migration des anciennes pistes (artiste en texte -> identifiants)
  useEffect(() => {
    getAllTracks().then(async (rows) => {
      const out = [];
      for (const t of rows) {
        if (t.artistIds && t.tags && 'folderId' in t) {
          out.push(t);
          continue;
        }
        const fixed = {
          ...t,
          tags: t.tags ?? [],
          folderId: t.folderId ?? null,
          artistIds: t.artistIds ?? resolveArtistIds(t.artist ? [t.artist] : []),
        };
        await saveTrack(fixed);
        out.push(fixed);
      }
      setTrackList(out);
    });
  }, []);

  // Ajoute un fichier (audio ou vidéo, tout format lisible par le navigateur)
  const importOne = async (file, folderId) => {
    const probe = await probeMedia(file);
    if (!probe) return false; // format non lisible : ignoré
    const { artistNames, ...track } = await readTrack(file, probe);
    // Titre restauré depuis une sauvegarde : on reprend son id, ses playlists et son rangement
    const pend = await takePending(`${file.name}|${file.size}`);
    if (pend) {
      const { key, cover, ...meta } = pend;
      Object.assign(track, meta, { file, cover: cover ?? track.cover, size: file.size });
    } else {
      track.artistIds = resolveArtistIds(artistNames);
      track.folderId = folderId;
    }
    await saveTrack(track);
    setTrackList([...tracksRef.current, track]);
    return true;
  };

  // Crée (ou retrouve) une chaîne de dossiers ["Rock", "Live"] et renvoie l'id du dernier
  const ensureFolderPath = (names) => {
    let parent = null;
    for (const name of names) {
      let f = get('folders').find((x) => x.name === name && (x.parentId ?? null) === parent);
      if (!f) {
        f = { id: crypto.randomUUID(), name, color: DEFAULT_FOLDER_STYLE.color, icon: DEFAULT_FOLDER_STYLE.icon, parentId: parent };
        commit('folders', [...get('folders'), f]);
      }
      parent = f.id;
    }
    return parent;
  };

  const runImport = async (items) => {
    setReport(null);
    setImporting((n) => n + items.length);
    let ok = 0;
    let skipped = 0;
    for (const { file, folderId } of items) {
      try {
        (await importOne(file, folderId)) ? ok++ : skipped++;
      } catch {
        skipped++;
      }
      setImporting((n) => n - 1);
    }
    setReport({ ok, skipped });
  };

  const importFiles = async (fileList, folderId = null) => runImport([...fileList].map((file) => ({ file, folderId })));

  // Importe un dossier entier et recrée son arborescence (sous-dossiers inclus)
  const importFolder = async (fileList) =>
    runImport(
      [...fileList].map((file) => {
        const parts = (file.webkitRelativePath || file.name).split('/');
        return { file, folderId: ensureFolderPath(parts.slice(0, -1)) };
      })
    );

  // Modification de pistes : set remplace, addArtistIds / addTags ajoutent
  const applyEdit = useCallback(async (ids, { set = {}, addArtistIds = [], addTags = [] } = {}) => {
    const prev = tracksRef.current;
    const next = prev.map((t) =>
      ids.includes(t.id)
        ? {
            ...t,
            ...set,
            artistIds: uniq([...(set.artistIds ?? t.artistIds), ...addArtistIds]),
            tags: uniq([...(set.tags ?? t.tags), ...addTags]),
          }
        : t
    );
    setTrackList(next);
    await Promise.all(next.filter((t, i) => t !== prev[i]).map(saveTrack));
  }, []);

  const setFavorite = useCallback((ids, value) => applyEdit(ids, { set: { favorite: value } }), [applyEdit]);
  const moveToFolder = useCallback((ids, folderId) => applyEdit(ids, { set: { folderId } }), [applyEdit]);

  const removeTracks = useCallback(async (ids) => {
    await Promise.all(ids.map(deleteTrack));
    setTrackList(tracksRef.current.filter((t) => !ids.includes(t.id)));
    commit(
      'playlists',
      get('playlists').map((p) => ({ ...p, trackIds: p.trackIds.filter((id) => !ids.includes(id)) }))
    );
  }, []);

  // Artistes
  const createArtist = (name, tags = []) => {
    const id = crypto.randomUUID();
    commit('artists', [...get('artists'), { id, name, tags }]);
    return id;
  };
  const updateArtist = (id, patch) =>
    commit('artists', get('artists').map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const deleteArtist = async (id) => {
    commit('artists', get('artists').filter((a) => a.id !== id));
    const prev = tracksRef.current;
    setTrackList(prev.map((t) => (t.artistIds.includes(id) ? { ...t, artistIds: t.artistIds.filter((x) => x !== id) } : t)));
    await Promise.all(tracksRef.current.filter((t, i) => t !== prev[i]).map(saveTrack));
  };

  // Banque de pochettes : une copie est conservée à chaque pochette posée
  useEffect(() => {
    getAllCovers().then((list) => setCovers(list.sort((a, b) => b.addedAt - a.addedAt)));
  }, []);
  const addCover = async (blob) => {
    const c = { id: crypto.randomUUID(), blob, addedAt: Date.now() };
    await saveCover(c);
    setCovers((l) => [c, ...l]);
    return c.id;
  };
  const removeCover = async (id) => {
    await deleteCover(id);
    setCovers((l) => l.filter((c) => c.id !== id));
  };

  // Tri et ordre libre des dossiers, ordre libre des playlists
  const setFolderSort = (id, sortMode) =>
    commit('folders', get('folders').map((f) => (f.id === id ? { ...f, sortMode } : f)));
  const setFolderOrder = (id, order) =>
    commit('folders', get('folders').map((f) => (f.id === id ? { ...f, order, sortMode: 'manual' } : f)));
  const setPlaylistOrder = (id, ids) =>
    commit('playlists', get('playlists').map((p) => (p.id === id ? { ...p, trackIds: ids } : p)));

  // Dossiers
  const createFolder = (data) => {
    const id = crypto.randomUUID();
    commit('folders', [...get('folders'), { id, parentId: null, ...data }]);
    return id;
  };
  const updateFolder = (id, patch) =>
    commit('folders', get('folders').map((f) => (f.id === id ? { ...f, ...patch } : f)));
  // Supprimer un dossier ne supprime pas son contenu : sous-dossiers et titres remontent au parent
  const deleteFolder = async (id) => {
    const parent = get('folders').find((f) => f.id === id)?.parentId ?? null;
    commit(
      'folders',
      get('folders')
        .filter((f) => f.id !== id)
        .map((f) => (f.parentId === id ? { ...f, parentId: parent } : f))
    );
    await applyEdit(
      tracksRef.current.filter((t) => t.folderId === id).map((t) => t.id),
      { set: { folderId: parent } }
    );
  };

  // Playlists
  const createPlaylist = (name) => {
    const id = crypto.randomUUID();
    commit('playlists', [...get('playlists'), { id, name, trackIds: [] }]);
    return id;
  };
  const renamePlaylist = (id, name) =>
    commit('playlists', get('playlists').map((x) => (x.id === id ? { ...x, name } : x)));
  const deletePlaylist = (id) => commit('playlists', get('playlists').filter((x) => x.id !== id));
  const addToPlaylist = (id, ids) =>
    commit(
      'playlists',
      get('playlists').map((x) => (x.id === id ? { ...x, trackIds: uniq([...x.trackIds, ...ids]) } : x))
    );
  const removeFromPlaylist = (id, ids) =>
    commit(
      'playlists',
      get('playlists').map((x) => (x.id === id ? { ...x, trackIds: x.trackIds.filter((t) => !ids.includes(t)) } : x))
    );
  const movePlaylistTrack = (id, tid, dir) =>
    commit(
      'playlists',
      get('playlists').map((x) => {
        if (x.id !== id) return x;
        const a = [...x.trackIds];
        const i = a.indexOf(tid);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= a.length) return x;
        [a[i], a[j]] = [a[j], a[i]];
        return { ...x, trackIds: a };
      })
    );

  return {
    tracks,
    artists,
    folders,
    playlists,
    importing,
    importFiles,
    importFolder,
    setFolderSort,
    setFolderOrder,
    setPlaylistOrder,
    covers,
    addCover,
    removeCover,
    report,
    setReport,
    applyEdit,
    setFavorite,
    moveToFolder,
    removeTracks,
    resolveArtistIds,
    createArtist,
    updateArtist,
    deleteArtist,
    createFolder,
    updateFolder,
    deleteFolder,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addToPlaylist,
    removeFromPlaylist,
    movePlaylistTrack,
  };
}
