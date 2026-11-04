import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { usePlayback } from '../hooks/usePlayback.js';

import {
  DEFAULT_MOODS,
  SKIP,
  descendantsOf,
  isMediaFile,
  isVideoFile,
  moveItem,
  parseYouTubeId,
  uid,
  uniqSorted,
} from '../lib/core.js';

import { deleteFile, getFile, putFile } from '../lib/db.js';

import { fetchYouTubeMeta, thumbFor } from '../lib/youtube.js';

import { Glyph, Mascot } from '../components/ui.jsx';

import Nav from '../components/Nav.jsx';

import Home, { MoodsPage, MorePage } from '../components/Home.jsx';

import Library, {
  FavoritesPage,
  HistoryPage,
  VideosPage,
} from '../components/Library.jsx';

import Folders from '../components/Folders.jsx';
import Playlists from '../components/Playlists.jsx';
import ImagesPage from '../components/Images.jsx';
import SearchPage from '../components/Search.jsx';
import Player from '../components/Player.jsx';
import VideoScreen from '../components/VideoScreen.jsx';

import {
  AddSheet,
  CropSheet,
  FolderSheet,
  ImagePickerSheet,
  LyricsSheet,
  MoodSheet,
  PickSheet,
  PlaylistSheet,
  TrackSheet,
  YouTubeSheet,
} from '../components/Sheets.jsx';

const KEY = 'melomania:v3';
const OLD_KEY = 'melomania:v2';

const EMPTY = {
  tracks: [],
  folders: [],
  playlists: [],
  moods: DEFAULT_MOODS,
  images: [],
  imageFolders: [],
  history: [],
  customOrder: [],
};

const TRACK_DEFAULTS = {
  album: '',
  genre: '',
  tags: [],
  moods: [],
  fav: false,
  imageId: null,
  duration: 0,
  lyrics: null,
  coverUrl: null,
};

// Lit l'état v3, ou convertit l'état v2 (dossiers sans liste de titres, pochettes locales).
function migrate(raw) {
  if (!raw) return null;
  if (raw.version === 3 || raw.playlists) {
    return {
      ...EMPTY,
      ...raw,
      tracks: (raw.tracks ?? []).map((t) => ({ ...TRACK_DEFAULTS, ...t })),
      moods: raw.moods?.length ? raw.moods : DEFAULT_MOODS,
    };
  }
  // v2
  const tracks = (raw.tracks ?? []).map((t) => ({
    ...TRACK_DEFAULTS,
    id: t.id,
    type: t.type,
    title: t.title,
    artists: t.artists,
    ytId: t.ytId,
    addedAt: t.addedAt,
    moods: t.moods ?? [],
    coverUrl: t.coverUrl ?? null,
    imageId: t.hasCover ? `legacy:${t.id}` : null,
  }));
  const images = (raw.tracks ?? [])
    .filter((t) => t.hasCover)
    .map((t) => ({ id: `legacy:${t.id}`, name: t.title, parentId: null, key: `c:${t.id}` }));
  const folders = (raw.folders ?? []).map((f, i) => ({
    ...f,
    order: i,
    trackIds: (raw.tracks ?? []).filter((t) => t.folderIds?.includes(f.id)).map((t) => t.id),
  }));
  return {
    ...EMPTY,
    tracks,
    folders,
    moods: raw.moods?.length ? raw.moods : DEFAULT_MOODS,
    images,
    history: (raw.recent ?? []).map((id) => ({ id, at: Date.now() })),
  };
}

function reducer(s, a) {
  switch (a.type) {
    case 'load':
      return a.state;
    case 'addTracks':
      return { ...s, tracks: [...a.tracks, ...s.tracks] };
    case 'updateTrack':
      return { ...s, tracks: s.tracks.map((t) => (t.id === a.id ? { ...t, ...a.patch } : t)) };
    case 'removeTrack':
      return {
        ...s,
        tracks: s.tracks.filter((t) => t.id !== a.id),
        folders: s.folders.map((f) => ({ ...f, trackIds: f.trackIds.filter((x) => x !== a.id) })),
        playlists: s.playlists.map((p) => ({ ...p, trackIds: p.trackIds.filter((x) => x !== a.id) })),
        customOrder: s.customOrder.filter((x) => x !== a.id),
        history: s.history.filter((h) => h.id !== a.id),
      };
    case 'toggleFav':
      return { ...s, tracks: s.tracks.map((t) => (t.id === a.id ? { ...t, fav: !t.fav } : t)) };
    case 'setCustomOrder':
      return { ...s, customOrder: a.ids };
    case 'upsertFolder': {
      const exists = s.folders.some((f) => f.id === a.folder.id);
      const folder = { trackIds: [], order: s.folders.length, ...a.folder };
      return {
        ...s,
        folders: exists ? s.folders.map((f) => (f.id === folder.id ? { ...f, ...a.folder } : f)) : [...s.folders, folder],
      };
    }
    case 'removeFolder': {
      const ids = descendantsOf(s.folders, a.id);
      return { ...s, folders: s.folders.filter((f) => !ids.includes(f.id)) };
    }
    case 'reorderFolders': {
      // a.ids = nouvel ordre des frères (même parent)
      const order = new Map(a.ids.map((id, i) => [id, i]));
      return {
        ...s,
        folders: s.folders.map((f) => (order.has(f.id) ? { ...f, order: order.get(f.id) } : f)),
      };
    }
    case 'toggleFolderTrack':
      return {
        ...s,
        folders: s.folders.map((f) =>
          f.id !== a.folderId
            ? f
            : {
                ...f,
                trackIds: f.trackIds.includes(a.trackId)
                  ? f.trackIds.filter((x) => x !== a.trackId)
                  : [...f.trackIds, a.trackId],
              }
        ),
      };
    case 'setFolderTracks':
      return { ...s, folders: s.folders.map((f) => (f.id === a.folderId ? { ...f, trackIds: a.ids } : f)) };
    case 'upsertPlaylist': {
      const exists = s.playlists.some((p) => p.id === a.playlist.id);
      const pl = { trackIds: [], addedAt: Date.now(), ...a.playlist };
      return {
        ...s,
        playlists: exists ? s.playlists.map((p) => (p.id === pl.id ? { ...p, ...a.playlist } : p)) : [pl, ...s.playlists],
      };
    }
    case 'removePlaylist':
      return { ...s, playlists: s.playlists.filter((p) => p.id !== a.id) };
    case 'setPlaylistTracks':
      return { ...s, playlists: s.playlists.map((p) => (p.id === a.id ? { ...p, trackIds: a.ids } : p)) };
    case 'upsertMood': {
      const exists = s.moods.some((m) => m.id === a.mood.id);
      return {
        ...s,
        moods: exists ? s.moods.map((m) => (m.id === a.mood.id ? a.mood : m)) : [...s.moods, a.mood],
      };
    }
    case 'removeMood':
      return {
        ...s,
        moods: s.moods.filter((m) => m.id !== a.id),
        tracks: s.tracks.map((t) => ({ ...t, moods: t.moods.filter((x) => x !== a.id) })),
      };
    case 'upsertImage': {
      const exists = s.images.some((i) => i.id === a.image.id);
      return {
        ...s,
        images: exists ? s.images.map((i) => (i.id === a.image.id ? { ...i, ...a.image } : i)) : [...s.images, a.image],
      };
    }
    case 'removeImages': {
      const ids = a.ids;
      return {
        ...s,
        images: s.images.filter((i) => !ids.includes(i.id)),
        tracks: s.tracks.map((t) => (ids.includes(t.imageId) ? { ...t, imageId: null } : t)),
        playlists: s.playlists.map((p) => (ids.includes(p.imageId) ? { ...p, imageId: null } : p)),
      };
    }
    case 'upsertImageFolder': {
      const exists = s.imageFolders.some((f) => f.id === a.folder.id);
      return {
        ...s,
        imageFolders: exists
          ? s.imageFolders.map((f) => (f.id === a.folder.id ? { ...f, ...a.folder } : f))
          : [...s.imageFolders, a.folder],
      };
    }
    case 'removeImageFolders':
      return {
        ...s,
        imageFolders: s.imageFolders.filter((f) => !a.ids.includes(f.id)),
      };
    case 'played': {
      const last = s.history[0];
      if (last && last.id === a.id && Date.now() - last.at < 20000) return s;
      return { ...s, history: [{ id: a.id, at: Date.now() }, ...s.history].slice(0, 300) };
    }
    case 'clearHistory':
      return { ...s, history: [] };
    default:
      return s;
  }
}

const cleanName = (name) => name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || 'Sans titre';

export default function App() {
  const [state, dispatch] = useReducer(reducer, EMPTY);
  const { tracks, folders, playlists, moods, images, imageFolders, history: playHistory, customOrder } = state;
  const [loaded, setLoaded] = useState(false);
  const [version, setVersion] = useState(0);
  const [route, setRoute] = useState({ name: 'home' });
  const [sheet, setSheet] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [videoId, setVideoId] = useState(null);
  const [videoAudio, setVideoAudio] = useState(false);
  const [toast, setToast] = useState(null);
  const [dragging, setDragging] = useState(false);
  const mediaUrls = useRef(new Map());
  const imgUrls = useRef(new Map());

  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

  const notify = useCallback((text) => setToast({ id: uid('n'), text }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  const srcFor = useCallback((id) => mediaUrls.current.get(id) ?? null, []);

  const pb = usePlayback({
    byId,
    srcFor,
    notify,
    onPlayed: (id) => dispatch({ type: 'played', id }),
    onMeta: (id, d) => dispatch({ type: 'updateTrack', id, patch: { duration: d } }),
  });

  const coverOf = (t) => {
    if (!t) return null;
    if (t.coverUrl) return t.coverUrl;
    if (t.imageId) return imgUrls.current.get(t.imageId) ?? null;
    return null;
  };

  // Démarrage : état sauvegardé puis fichiers (médias et images) depuis IndexedDB.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let stored = null;
      try {
        stored = migrate(JSON.parse(localStorage.getItem(KEY)) ?? JSON.parse(localStorage.getItem(OLD_KEY)));
      } catch {
        stored = null;
      }
      if (stored) dispatch({ type: 'load', state: stored });
      for (const t of stored?.tracks ?? []) {
        if (t.type === 'youtube') continue;
        try {
          const f = await getFile(t.id);
          if (f) mediaUrls.current.set(t.id, URL.createObjectURL(f));
        } catch {
          /* média illisible */
        }
      }
      for (const img of stored?.images ?? []) {
        try {
          const f = await getFile(img.key);
          if (f) imgUrls.current.set(img.id, URL.createObjectURL(f));
        } catch {
          /* image illisible */
        }
      }
      navigator.storage?.persist?.();
      if (!cancelled) {
        setVersion((v) => v + 1);
        setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ version: 3, ...state }));
      } catch {
        notify('Stockage plein : supprime des titres ou des images.');
      }
    }, 250);
    return () => clearTimeout(t);
  }, [state, loaded]);

  // Routes : pushState pour que le retour arrière (et le geste Android) fonctionne.
  const go = (r, replace = false) => {
    if (replace) history.replaceState(r, '');
    else history.pushState(r, '');
    setRoute(r);
    window.scrollTo?.({ top: 0 });
  };
  useEffect(() => {
    window.history.replaceState({ name: 'home' }, '');
    const onPop = (e) => setRoute(e.state ?? { name: 'home' });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openVideo = (id) => {
    setVideoId(id);
    setVideoAudio(!pb.playing);
  };
  useEffect(() => {
    if (pb.playing && videoAudio) setVideoAudio(false);
  }, [pb.playing]);
  const setVideoAudioOn = (on) => {
    setVideoAudio(on);
    if (on) pb.pause();
  };

  const activate = (id, ids) => {
    const t = byId.get(id);
    if (!t) return;
    if (t.type === 'video') openVideo(id);
    else pb.play(id, ids);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (videoId || document.querySelector('[data-modal="open"]')) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        if (!(tag === 'INPUT' && e.target.type === 'range')) return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space' && pb.current) {
        e.preventDefault();
        pb.toggle();
      } else if (e.key === 'ArrowRight' && pb.current) {
        e.preventDefault();
        pb.skip(SKIP);
      } else if (e.key === 'ArrowLeft' && pb.current) {
        e.preventDefault();
        pb.skip(-SKIP);
      } else if (e.key === 'Escape' && expanded) {
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- Import ----

  const importFiles = async (fileList, folderId = null) => {
    const files = Array.from(fileList ?? []);
    const media = files.filter(isMediaFile);
    if (!media.length) {
      if (files.length) notify('Ce fichier n’est pas un son ni une vidéo.');
      return;
    }
    const created = [];
    try {
      for (const file of media) {
        const id = uid('t');
        await putFile(id, file);
        mediaUrls.current.set(id, URL.createObjectURL(file));
        created.push({
          ...TRACK_DEFAULTS,
          id,
          type: isVideoFile(file) ? 'video' : 'audio',
          title: cleanName(file.name),
          artists: 'Artiste inconnu',
          addedAt: Date.now(),
        });
      }
    } catch {
      notify('Impossible d’enregistrer ce fichier (espace plein ?).');
    }
    if (created.length) {
      dispatch({ type: 'addTracks', tracks: created });
      if (folderId) dispatch({ type: 'setFolderTracks', folderId, ids: [...created.map((t) => t.id), ...(folders.find((f) => f.id === folderId)?.trackIds ?? [])] });
    }
    const skipped = files.length - media.length;
    if (created.length === 1 && !skipped) {
      setSheet({ type: 'track', id: created[0].id });
      notify('Titre ajouté. Complète ses infos.');
    } else if (created.length) {
      notify(`${created.length} ajouté${created.length > 1 ? 's' : ''}${skipped ? `, ${skipped} ignoré${skipped > 1 ? 's' : ''}` : ''}`);
    }
  };

  const addYouTube = async (url) => {
    const ytId = parseYouTubeId(url);
    if (!ytId) return 'Ce lien ne ressemble pas à une vidéo YouTube.';
    const meta = await fetchYouTubeMeta(ytId);
    dispatch({
      type: 'addTracks',
      tracks: [
        {
          ...TRACK_DEFAULTS,
          id: uid('t'),
          type: 'youtube',
          ytId,
          title: meta?.title ?? 'Vidéo YouTube',
          artists: meta?.artists ?? 'YouTube',
          coverUrl: thumbFor(ytId),
          addedAt: Date.now(),
        },
      ],
    });
    notify('Lien YouTube ajouté');
    return null;
  };

  // ---- Images : banque locale, recadrage carré ----

  const saveImage = async (blob, { name, parentId = null, trackId = null, playlistId = null }) => {
    const id = uid('i');
    const key = `img:${id}`;
    await putFile(key, blob);
    imgUrls.current.set(id, URL.createObjectURL(blob));
    dispatch({ type: 'upsertImage', image: { id, name: name || 'Image', parentId, key } });
    if (trackId) dispatch({ type: 'updateTrack', id: trackId, patch: { imageId: id, coverUrl: null } });
    if (playlistId) dispatch({ type: 'upsertPlaylist', playlist: { id: playlistId, imageId: id } });
    setVersion((v) => v + 1);
    notify('Image enregistrée dans la banque');
    return id;
  };

  const removeImages = async (ids) => {
    for (const id of ids) {
      const img = state.images.find((i) => i.id === id);
      if (img) await deleteFile(img.key).catch(() => {});
      const u = imgUrls.current.get(id);
      if (u) URL.revokeObjectURL(u);
      imgUrls.current.delete(id);
    }
    dispatch({ type: 'removeImages', ids });
    setVersion((v) => v + 1);
  };

  const removeImageFolder = (id) => {
    const ids = descendantsOf(imageFolders, id);
    const imgIds = images.filter((i) => ids.includes(i.parentId)).map((i) => i.id);
    removeImages(imgIds);
    dispatch({ type: 'removeImageFolders', ids });
    notify('Dossier d’images supprimé');
  };

  const setTrackImage = (trackId, imageId) => {
    dispatch({ type: 'updateTrack', id: trackId, patch: { imageId, coverUrl: null } });
  };

  // ---- Titres ----

  const removeTrack = async (id) => {
    const m = mediaUrls.current.get(id);
    if (m) URL.revokeObjectURL(m);
    mediaUrls.current.delete(id);
    await deleteFile(id).catch(() => {});
    if (videoId === id) setVideoId(null);
    dispatch({ type: 'removeTrack', id });
    setSheet(null);
    notify('Titre retiré');
  };

  const saveTrack = (id, patch) => {
    dispatch({ type: 'updateTrack', id, patch });
    setSheet(null);
    notify('Modifications enregistrées');
  };

  const reorderCustom = (fromIdx, toIdx, displayedIds) => {
    dispatch({ type: 'setCustomOrder', ids: moveItem(displayedIds, fromIdx, toIdx) });
  };

  // ---- Dossiers ----

  const saveFolder = (f) => {
    dispatch({
      type: 'upsertFolder',
      folder: { id: f.id ?? uid('f'), name: f.name, color: f.color, icon: f.icon, parentId: f.parentId ?? null, ...(f.id ? {} : { trackIds: [] }) },
    });
    notify(f.id ? 'Dossier mis à jour' : 'Dossier créé');
  };

  const deleteFolder = (id) => {
    dispatch({ type: 'removeFolder', id });
    if (route.name === 'folder' && route.id === id) go({ name: 'folders' }, true);
    setSheet(null);
    notify('Dossier supprimé. Les titres restent dans ta bibliothèque.');
  };

  const reorderFolderSiblings = (parentId, fromIdx, toIdx) => {
    const siblings = folders
      .filter((f) => (f.parentId ?? null) === (parentId ?? null))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    dispatch({ type: 'reorderFolders', ids: moveItem(siblings.map((f) => f.id), fromIdx, toIdx) });
  };

  const moveFolderTrack = (folderId, fromIdx, toIdx) => {
    const f = folders.find((x) => x.id === folderId);
    if (!f) return;
    dispatch({ type: 'setFolderTracks', folderId, ids: moveItem(f.trackIds, fromIdx, toIdx) });
  };

  // ---- Playlists ----

  const savePlaylist = (p) => {
    const id = p.id ?? uid('p');
    dispatch({ type: 'upsertPlaylist', playlist: { id, name: p.name, color: p.color, icon: p.icon, imageId: p.imageId ?? null, ...(p.id ? {} : { trackIds: [] }) } });
    notify(p.id ? 'Playlist mise à jour' : 'Playlist créée');
    return id;
  };

  const deletePlaylist = (id) => {
    dispatch({ type: 'removePlaylist', id });
    if (route.name === 'playlist' && route.id === id) go({ name: 'playlists' }, true);
    setSheet(null);
    notify('Playlist supprimée');
  };

  const togglePlaylistTrack = (playlistId, trackId) => {
    const p = playlists.find((x) => x.id === playlistId);
    if (!p) return;
    const ids = p.trackIds.includes(trackId) ? p.trackIds.filter((x) => x !== trackId) : [...p.trackIds, trackId];
    dispatch({ type: 'setPlaylistTracks', id: playlistId, ids });
  };

  const movePlaylistTrack = (playlistId, fromIdx, toIdx) => {
    const p = playlists.find((x) => x.id === playlistId);
    if (!p) return;
    dispatch({ type: 'setPlaylistTracks', id: playlistId, ids: moveItem(p.trackIds, fromIdx, toIdx) });
  };

  // ---- Humeurs ----

  const saveMood = (m) => {
    dispatch({ type: 'upsertMood', mood: { id: m.id ?? uid('m'), label: m.label, color: m.color, icon: m.icon } });
    notify(m.id ? 'Humeur mise à jour' : 'Humeur créée');
  };

  const deleteMood = (id) => {
    dispatch({ type: 'removeMood', id });
    setSheet(null);
    notify('Humeur supprimée');
  };

  const close = () => setSheet(null);
  const folderById = (id) => folders.find((f) => f.id === id) ?? null;
  const playlistById = (id) => playlists.find((p) => p.id === id) ?? null;

  const toggleFav = (id) => dispatch({ type: 'toggleFav', id });

  const ctx = {
    tracks,
    folders,
    playlists,
    moods,
    images,
    imageFolders,
    history: playHistory,
    customOrder,
    byId,
    currentId: pb.current?.id ?? null,
    playing: pb.playing,
    upNext: pb.upNext,
    activate,
    addNext: pb.addNext,
    go,
    route,
    openSheet: setSheet,
    coverOf,
    imgUrl: (id) => imgUrls.current.get(id) ?? null,
    version,
    toggleFav,
    toggleFolderTrack: (folderId, trackId) => dispatch({ type: 'toggleFolderTrack', folderId, trackId }),
    reorderFolderSiblings,
    moveFolderTrack,
    togglePlaylistTrack,
    movePlaylistTrack,
    reorderCustom,
    clearHistory: () => dispatch({ type: 'clearHistory' }),
    removeImage: (id) => removeImages([id]),
    removeImageFolder,
    upsertImageFolder: (folder) => dispatch({ type: 'upsertImageFolder', folder: { id: folder.id ?? uid('g'), name: folder.name, parentId: folder.parentId ?? null } }),
  };

  const renderPage = () => {
    switch (route.name) {
      case 'library':
        return <Library ctx={ctx} mood={route.mood ?? null} />;
      case 'favorites':
        return <FavoritesPage ctx={ctx} />;
      case 'history':
        return <HistoryPage ctx={ctx} />;
      case 'videos':
        return <VideosPage ctx={ctx} />;
      case 'folders':
        return <Folders ctx={ctx} folderId={null} />;
      case 'folder':
        return <Folders ctx={ctx} folderId={route.id} />;
      case 'playlists':
        return <Playlists ctx={ctx} playlistId={null} />;
      case 'playlist':
        return <Playlists ctx={ctx} playlistId={route.id} />;
      case 'images':
        return <ImagesPage ctx={ctx} folderId={route.id ?? null} />;
      case 'search':
        return <SearchPage ctx={ctx} initialQuery={route.q ?? ''} />;
      case 'moods':
        return <MoodsPage ctx={ctx} />;
      case 'more':
        return <MorePage ctx={ctx} />;
      default:
        return <Home ctx={ctx} />;
    }
  };

  const renderSheet = () => {
    switch (sheet.type) {
      case 'add':
        return (
          <AddSheet
            onClose={close}
            onFiles={(files) => {
              close();
              importFiles(files, route.name === 'folder' ? route.id : null);
            }}
            onYouTube={() => setSheet({ type: 'youtube' })}
            onFolder={() => setSheet({ type: 'folder', parentId: route.name === 'folder' ? route.id : null })}
            onPlaylist={() => setSheet({ type: 'playlist' })}
            onMood={() => setSheet({ type: 'mood' })}
          />
        );
      case 'youtube':
        return (
          <YouTubeSheet
            onClose={close}
            onSubmit={async (url) => {
              const err = await addYouTube(url);
              if (!err) close();
              return err;
            }}
          />
        );
      case 'folder':
        return (
          <FolderSheet
            folder={sheet.id ? folderById(sheet.id) : null}
            parentId={sheet.parentId ?? null}
            folders={folders}
            onClose={close}
            onSave={(f) => {
              saveFolder({ ...f, id: sheet.id });
              close();
            }}
            onDelete={() => {
              if (window.confirm('Supprimer ce dossier ? Les titres restent dans ta bibliothèque.')) deleteFolder(sheet.id);
            }}
          />
        );
      case 'playlist':
        return (
          <PlaylistSheet
            playlist={sheet.id ? playlistById(sheet.id) : null}
            images={images}
            imgUrl={ctx.imgUrl}
            onClose={close}
            onOpenImagePicker={(pid) => setSheet({ type: 'imagePicker', target: { playlistId: pid } })}
            onSave={(p) => {
              const id = savePlaylist({ ...p, id: sheet.id });
              if (!sheet.id) go({ name: 'playlist', id });
              close();
            }}
            onDelete={() => {
              if (window.confirm('Supprimer cette playlist ? Les titres restent dans ta bibliothèque.')) deletePlaylist(sheet.id);
            }}
          />
        );
      case 'mood':
        return (
          <MoodSheet
            mood={sheet.id ? moods.find((m) => m.id === sheet.id) ?? null : null}
            onClose={close}
            onSave={(m) => {
              saveMood({ ...m, id: sheet.id });
              close();
            }}
            onDelete={() => {
              if (window.confirm('Supprimer cette humeur ? Elle sera retirée de tous les titres.')) deleteMood(sheet.id);
            }}
          />
        );
      case 'track': {
        const track = byId.get(sheet.id);
        if (!track) return null;
        return (
          <TrackSheet
            track={track}
            folders={folders}
            moods={moods}
            genres={uniqSorted(tracks.map((t) => t.genre))}
            allTags={uniqSorted(tracks.flatMap((t) => t.tags ?? []))}
            coverUrl={coverOf(track)}
            onClose={close}
            onSave={(patch) => saveTrack(track.id, patch)}
            onToggleFolder={(folderId) => ctx.toggleFolderTrack(folderId, track.id)}
            onOpenImagePicker={() => setSheet({ type: 'imagePicker', target: { trackId: track.id } })}
            onOpenLyrics={() => setSheet({ type: 'lyrics', id: track.id })}
            onRemoveImage={() => setTrackImage(track.id, null)}
            onDelete={() => {
              if (window.confirm('Retirer ce titre de Melomania ?')) removeTrack(track.id);
            }}
          />
        );
      }
      case 'imagePicker':
        return (
          <ImagePickerSheet
            images={images}
            folders={imageFolders}
            imgUrl={ctx.imgUrl}
            onClose={close}
            onPick={(imageId) => {
              if (sheet.target.trackId) setTrackImage(sheet.target.trackId, imageId);
              if (sheet.target.playlistId) dispatch({ type: 'upsertPlaylist', playlist: { id: sheet.target.playlistId, imageId } });
              close();
            }}
            onImport={(file) => setSheet({ type: 'crop', file, target: sheet.target, parentId: null })}
          />
        );
      case 'crop':
        return (
          <CropSheet
            file={sheet.file}
            onClose={close}
            onConfirm={async (blob, name) => {
              const t = sheet.target ?? {};
              await saveImage(blob, { name, parentId: sheet.parentId ?? null, trackId: t.trackId ?? null, playlistId: t.playlistId ?? null });
              close();
            }}
          />
        );
      case 'lyrics': {
        const track = byId.get(sheet.id);
        if (!track) return null;
        return (
          <LyricsSheet
            track={track}
            isCurrent={pb.current?.id === track.id}
            time={pb.time}
            onClose={close}
            onSave={(lyrics) => {
              dispatch({ type: 'updateTrack', id: track.id, patch: { lyrics } });
              close();
              notify('Paroles enregistrées');
            }}
          />
        );
      }
      case 'pick': {
        if (sheet.kind === 'folder') {
          const folder = folderById(sheet.id);
          if (!folder) return null;
          return (
            <PickSheet
              title={`Titres de « ${folder.name} »`}
              tracks={tracks}
              selected={folder.trackIds}
              onToggle={(trackId) => ctx.toggleFolderTrack(folder.id, trackId)}
              onClose={close}
            />
          );
        }
        const pl = playlistById(sheet.id);
        if (!pl) return null;
        return (
          <PickSheet
            title={`Titres de « ${pl.name} »`}
            tracks={tracks}
            selected={pl.trackIds}
            onToggle={(trackId) => togglePlaylistTrack(pl.id, trackId)}
            onClose={close}
          />
        );
      }
      default:
        return null;
    }
  };

  const videoTrack = videoId ? byId.get(videoId) ?? null : null;
  const showPlayer = !!pb.current;
  const currentRoute = route.name;

  return (
    <div
      className={`app route-${currentRoute}${showPlayer ? ' has-player' : ''}${videoTrack ? ' has-video' : ''}${dragging ? ' is-dragging' : ''}`}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.relatedTarget) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        importFiles(e.dataTransfer.files, route.name === 'folder' ? route.id : null);
      }}
    >
      <div className="ambient" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <Nav route={route} go={go} onAdd={() => setSheet({ type: 'add' })} />

      <div className="shell">
        <header className="topbar">
          <button type="button" className="brand" onClick={() => go({ name: 'home' })} aria-label="Accueil">
            <Mascot size={34} mood={pb.playing ? 'playing' : 'idle'} />
            <strong>Melomania</strong>
          </button>
          <button type="button" className="topbar-search" onClick={() => go({ name: 'search' })} aria-label="Rechercher">
            <Glyph name="search" size={20} />
          </button>
        </header>

        <main className="stage" key={`${route.name}-${route.id ?? ''}-${route.mood ?? ''}`}>
          {renderPage()}
        </main>
      </div>

      <audio ref={pb.audioRef} preload="auto" {...pb.audioEvents} />
      <div ref={pb.ytHostRef} className="yt-host" aria-hidden="true" />

      {pb.current && (
        <Player
          pb={pb}
          track={pb.current}
          cover={coverOf(pb.current)}
          moods={moods}
          expanded={expanded}
          setExpanded={setExpanded}
          onEdit={() => setSheet({ type: 'track', id: pb.current.id })}
          onLyrics={() => setSheet({ type: 'lyrics', id: pb.current.id })}
          onFav={() => toggleFav(pb.current.id)}
        />
      )}

      {videoTrack && (
        <VideoScreen
          track={videoTrack}
          src={srcFor(videoTrack.id)}
          audioOn={videoAudio}
          setAudioOn={setVideoAudioOn}
          musicPlaying={pb.playing}
          hasMusic={showPlayer}
          onResumeMusic={() => pb.resume()}
          onClose={() => setVideoId(null)}
        />
      )}

      {sheet && renderSheet()}

      {toast && (
        <div key={toast.id} className="toast" role="status">
          {toast.text}
        </div>
      )}

      {dragging && (
        <div className="drop-hint">
          <Glyph name="upload" size={40} />
          <span>Dépose tes fichiers ici</span>
        </div>
      )}
    </div>
  );
}
