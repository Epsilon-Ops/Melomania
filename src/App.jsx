import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLibrary } from './hooks/useLibrary';
import { usePlayback } from './hooks/usePlayback';
import { useSettings, setThemeVars } from './hooks/useSettings';
import { DEFAULT_COLORS } from './config/themes';
import { getFolderColor } from './config/folders';
import { flattenFolders } from './lib/folderTree';
import { SORTERS, SORT_LABELS, FOLDER_SORT_LABELS, applyManual } from './lib/sorting';
import { takeSharedFiles } from './lib/share';
import { ACCEPT } from './lib/metadata';
import { burst } from './lib/burst';
import { ensurePersistent } from './lib/persist';
import { analyzeTrack } from './lib/analyze';
import { paletteOf } from './lib/palette';
import { loadSession } from './lib/resume';
import { exportBackup, importBackup } from './lib/backup';
import Nav from './components/Nav';
import Topbar from './components/Topbar';
import TrackPage from './components/TrackPage';
import BulkBar from './components/BulkBar';
import MiniPlayer from './components/MiniPlayer';
import FullPlayer from './components/FullPlayer';
import CarMode from './components/CarMode';
import TrackMenu from './components/TrackMenu';
import TrackEditor from './components/TrackEditor';
import PlaylistForm from './components/PlaylistForm';
import FolderForm from './components/FolderForm';
import ArtistForm from './components/ArtistForm';
import ListPicker from './components/ListPicker';
import ArtistsView from './components/ArtistsView';
import StorageSheet from './components/StorageSheet';
import HomeView from './views/HomeView';
import ListsView from './views/ListsView';
import SettingsView from './views/SettingsView';
import { FoldersRoot, FolderHead, SortSheet, FOLDER_SORT_LABEL } from './views/FoldersView';

// Onglet actif selon le type de page
const TAB_OF = {
  home: 'home',
  library: 'music',
  favorites: 'music',
  artists: 'music',
  artist: 'music',
  folders: 'folders',
  folder: 'folders',
  lists: 'lists',
  pl: 'lists',
  tag: 'lists',
  options: 'settings',
};
const TAB_HOME = { home: 'home', music: 'library', folders: 'folders', lists: 'lists', settings: 'options' };
const MUSIC_CHIPS = [
  ['library', 'Titres'],
  ['favorites', 'Favoris'],
  ['artists', 'Artistes'],
];

export default function App() {
  const lib = useLibrary();
  const { settings, update } = useSettings();
  const pb = usePlayback({
    mode: settings.transition,
    fadeSec: 3,
    djBars: settings.djBars,
    graph: settings.transition === 'dj' || settings.visualizer,
    resume: settings.resume,
  });

  const fileRef = useRef(null);
  const folderRef = useRef(null);
  const pendingFolder = useRef(null);
  const contentRef = useRef(null);

  const [route, setRoute] = useState('home');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [sort, setSort] = useState('title');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [modal, setModal] = useState(null);
  const [fullOpen, setFullOpen] = useState(false);
  const [carOpen, setCarOpen] = useState(false);
  const [storageOpen, setStorageOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [kind, ...rest] = route.split(':');
  const param = rest.join(':');
  const tab = TAB_OF[kind] ?? 'home';

  const go = useCallback((r) => {
    setRoute(r);
    setQuery('');
    setSearching(false);
    setSelecting(false);
    setSelected(new Set());
    contentRef.current?.scrollTo({ top: 0 });
  }, []);
  const close = useCallback(() => setModal(null), []);
  const openPlayer = () => (settings.carMode ? setCarOpen(true) : setFullOpen(true));

  // Fichiers reçus via « Partager » (PWA installée sur Android)
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('shared')) return;
    history.replaceState(null, '', window.location.pathname);
    takeSharedFiles().then((files) => files.length && lib.importFiles(files));
  }, []);

  useEffect(() => {
    if (lib.report?.ok) burst();
  }, [lib.report]);

  useEffect(() => {
    ensurePersistent();
  }, []);

  // Analyse BPM / tonalité, un titre à la fois, en arrière-plan
  const analysisFailed = useRef(new Set());
  const [analysisKick, setAnalysisKick] = useState(0);
  const analysisBusy = useRef(false);
  useEffect(() => {
    if (analysisBusy.current) return;
    const todo = lib.tracks.find((t) => !t.analysis && !analysisFailed.current.has(t.id) && t.file.size < 80e6);
    if (!todo) return;
    const h = setTimeout(async () => {
      analysisBusy.current = true;
      try {
        const analysis = await analyzeTrack(todo.file);
        lib.applyEdit([todo.id], { set: { analysis } });
      } catch {
        analysisFailed.current.add(todo.id);
        setAnalysisKick((k) => k + 1);
      } finally {
        analysisBusy.current = false;
      }
    }, 1500);
    return () => clearTimeout(h);
  }, [lib.tracks, analysisKick]);

  // Thème « Pochette » : les couleurs et le fond suivent le titre en cours
  useEffect(() => {
    const st = document.documentElement.style;
    if (settings.themeId !== 'cover') {
      st.removeProperty('--dyn-img');
      return;
    }
    const cover = pb.current?.cover;
    if (!cover) {
      setThemeVars(DEFAULT_COLORS);
      st.removeProperty('--dyn-img');
      return;
    }
    let alive = true;
    paletteOf(cover).then((p) => {
      if (!alive) return;
      setThemeVars(p.colors);
      st.setProperty('--dyn-img', `url("${p.bg}")`);
    });
    return () => {
      alive = false;
    };
  }, [pb.current?.id, settings.themeId]);

  // Données dérivées
  const artistsById = useMemo(() => new Map(lib.artists.map((a) => [a.id, a])), [lib.artists]);
  const tracks = useMemo(
    () =>
      lib.tracks.map((t) => {
        const names = t.artistIds.map((id) => artistsById.get(id)?.name).filter(Boolean);
        return { ...t, artistNames: names, artist: names.join(', ') };
      }),
    [lib.tracks, artistsById]
  );
  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const allTags = useMemo(() => {
    const s = new Set();
    tracks.forEach((t) => t.tags.forEach((x) => s.add(x)));
    lib.artists.forEach((a) => (a.tags || []).forEach((x) => s.add(x)));
    return [...s].sort((a, b) => a.localeCompare(b, 'fr'));
  }, [tracks, lib.artists]);

  const folder = kind === 'folder' ? lib.folders.find((f) => f.id === param) : null;
  const playlist = kind === 'pl' ? lib.playlists.find((p) => p.id === param) : null;
  const artist = kind === 'artist' ? artistsById.get(param) : null;
  const folderMode = folder?.sortMode ?? 'manual';

  // Restauration de la session (file et position du dernier lancement, en pause)
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || !lib.tracks.length) return;
    restoredRef.current = true;
    const s = loadSession();
    if (!s?.ids?.length) return;
    const list = s.ids.map((id) => byId.get(id)).filter(Boolean);
    if (!list.length) return;
    const cur = list.findIndex((t) => t.id === s.ids[s.index]);
    pb.restore(list, Math.max(0, cur), s.time || 0);
  }, [lib.tracks.length, byId]);

  const base = useMemo(() => {
    switch (kind) {
      case 'favorites':
        return tracks.filter((t) => t.favorite);
      case 'pl':
        return playlist ? playlist.trackIds.map((id) => byId.get(id)).filter(Boolean) : [];
      case 'folder':
        return tracks.filter((t) => t.folderId === param);
      case 'artist':
        return tracks.filter((t) => t.artistIds.includes(param));
      case 'tag':
        return tracks.filter(
          (t) => t.tags.includes(param) || t.artistIds.some((id) => artistsById.get(id)?.tags?.includes(param))
        );
      default:
        return tracks;
    }
  }, [kind, param, tracks, byId, playlist, artistsById]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? base.filter((t) => [t.title, t.artist, t.album, t.genre, ...t.tags].some((v) => v && v.toLowerCase().includes(q)))
      : base;
    if (kind === 'pl') return list;
    if (kind === 'folder') {
      return folderMode === 'manual' ? applyManual(list, folder?.order) : [...list].sort(SORTERS[folderMode] ?? SORTERS.title);
    }
    return [...list].sort(SORTERS[sort]);
  }, [base, query, kind, sort, folderMode, folder]);

  const totalSec = visible.reduce((s, t) => s + (t.duration || 0), 0);
  const reorderable = !query && !selecting && (kind === 'pl' || (kind === 'folder' && folderMode === 'manual'));

  const onReorder = (from, to) => {
    const ids = visible.map((t) => t.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    if (kind === 'folder' && folder) lib.setFolderOrder(folder.id, ids);
    else if (kind === 'pl' && playlist) lib.setPlaylistOrder(playlist.id, ids);
  };

  const toggleSel = useCallback(
    (id) =>
      setSelected((s) => {
        const n = new Set(s);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        return n;
      }),
    []
  );
  const exitSelect = () => {
    setSelecting(false);
    setSelected(new Set());
  };
  const onRowClick = useCallback(
    (t, i) => (selecting ? toggleSel(t.id) : pb.playAt(visible, i)),
    [selecting, visible, toggleSel, pb.playAt]
  );
  const onMore = useCallback((track) => setModal({ type: 'menu', track }), []);

  const selIds = [...selected];
  const deleteIds = (ids) => {
    if (confirm(`Supprimer ${ids.length} titre(s) de la bibliothèque ?`)) lib.removeTracks(ids);
  };
  const playSelected = () => {
    const list = visible.filter((t) => selected.has(t.id));
    if (list.length) pb.playAt(list, 0);
    exitSelect();
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
        e.preventDefault();
        pb.toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pb.toggle]);

  const countOf = (fid) => tracks.filter((t) => t.folderId === fid).length;

  const exportLib = async () => {
    const blob = await exportBackup();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `melomania-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const importLib = async (file) => {
    try {
      await importBackup(file);
      window.location.reload();
    } catch (e) {
      alert(e.message || 'Sauvegarde illisible');
    }
  };

  // ---------- En-tête ----------
  const headers = {
    home: { title: 'Accueil', large: true },
    music: {
      title: { library: 'Musique', favorites: 'Favoris', artists: 'Artistes' }[kind] ?? artist?.name ?? 'Musique',
      large: kind === 'library' || kind === 'artists',
      back: kind === 'artist' ? 'artists' : null,
    },
    folders: folder
      ? { title: folder.name, back: folder.parentId ? `folder:${folder.parentId}` : 'folders' }
      : { title: 'Dossiers', large: true },
    lists:
      kind === 'pl'
        ? { title: playlist?.name ?? 'Liste', back: 'lists' }
        : kind === 'tag'
          ? { title: `#${param}`, back: 'lists' }
          : { title: 'Listes', large: true },
    settings: { title: 'Réglages', large: true },
  }[tab];

  const headerActions = (() => {
    if (tab === 'music' && (kind === 'library' || kind === 'favorites'))
      return (
        <button className="ib" aria-label="Importer des fichiers" onClick={() => fileRef.current?.click()}>
          ＋
        </button>
      );
    if (folder)
      return (
        <button className="ib" aria-label="Modifier le dossier" onClick={() => setModal({ type: 'folder', mode: 'edit', folder })}>
          ✎
        </button>
      );
    if (playlist)
      return (
        <button className="ib" aria-label="Modifier la liste" onClick={() => setModal({ type: 'playlist', mode: 'rename', id: playlist.id, name: playlist.name })}>
          ✎
        </button>
      );
    if (artist)
      return (
        <button className="ib" aria-label="Modifier l’artiste" onClick={() => setModal({ type: 'artist', artist })}>
          ✎
        </button>
      );
    return null;
  })();

  // ---------- Pages ----------
  const trackPageProps = {
    query,
    setQuery,
    searching,
    setSearching,
    selecting,
    onToggleSelecting: () => (selecting ? exitSelect() : setSelecting(true)),
    onSelectAll: () => setSelected(new Set(visible.map((t) => t.id))),
    onClearSelection: () => setSelected(new Set()),
    tracks: visible,
    totalSec,
    currentId: pb.current?.id,
    playing: pb.playing,
    selected,
    onRowClick,
    onMore,
    reorderable,
    onReorder,
  };

  const notice =
    lib.importing > 0 ? (
      <div className="banner">Import de {lib.importing} fichier(s)…</div>
    ) : lib.report ? (
      <button className="banner ok" onClick={() => lib.setReport(null)}>
        ✅ {lib.report.ok} importé(s)
        {lib.report.skipped ? ` · ⚠️ ${lib.report.skipped} ignoré(s), format non lisible` : ''}
      </button>
    ) : null;

  const musicChips = (
    <div className="chips-row" role="tablist">
      {MUSIC_CHIPS.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={kind === id} className={`pill ${kind === id ? 'on' : ''}`} onClick={() => go(id)}>
          {label}
        </button>
      ))}
    </div>
  );

  let page = null;
  if (tab === 'home') {
    page = (
      <HomeView
        tracks={tracks}
        pb={pb}
        folders={lib.folders}
        playlists={lib.playlists}
        mode={settings.transition}
        go={go}
        onOpenPlayer={openPlayer}
        onPlayFolder={(fid) => go(`folder:${fid}`)}
      />
    );
  } else if (tab === 'music') {
    page =
      kind === 'artists' ? (
        <>
          {musicChips}
          <ArtistsView
            artists={lib.artists}
            countOf={(aid) => tracks.filter((t) => t.artistIds.includes(aid)).length}
            onOpen={(aid) => go(`artist:${aid}`)}
            onEdit={(a) => setModal({ type: 'artist', artist: a })}
            onNew={() => setModal({ type: 'artist', artist: null })}
          />
        </>
      ) : (
        <TrackPage
          {...trackPageProps}
          extra={kind === 'artist' ? null : musicChips}
          notice={notice}
          sortValue={sort}
          sortOptions={SORT_LABELS}
          onSort={setSort}
          emptyText={tracks.length ? 'Aucun résultat' : 'Ajoutez vos fichiers audio ou vidéo pour commencer'}
        />
      );
  } else if (tab === 'folders') {
    page = folder ? (
      <TrackPage
        {...trackPageProps}
        extra={
          <FolderHead
            folder={folder}
            folders={lib.folders}
            countOf={countOf}
            onOpen={(fid) => go(`folder:${fid}`)}
            onNewSub={() => setModal({ type: 'folder', mode: 'new', parentId: folder.id })}
            onAddTracks={() => {
              pendingFolder.current = folder.id;
              fileRef.current?.click();
            }}
            onEdit={() => setModal({ type: 'folder', mode: 'edit', folder })}
            onSortSettings={() => setModal({ type: 'folder-sort' })}
            sortLabel={FOLDER_SORT_LABEL[folderMode] ?? 'Ordre libre'}
          />
        }
        notice={notice}
        emptyText="Ce dossier est vide. Ajoutez des titres ou glissez-y des fichiers."
      />
    ) : (
      <FoldersRoot
        folders={lib.folders}
        countOf={countOf}
        onOpen={(fid) => go(`folder:${fid}`)}
        onNew={() => setModal({ type: 'folder', mode: 'new' })}
        onImportFolder={() => folderRef.current?.click()}
      />
    );
  } else if (tab === 'lists') {
    page =
      kind === 'lists' ? (
        <ListsView
          playlists={lib.playlists}
          tags={allTags}
          onOpenPlaylist={(id) => go(`pl:${id}`)}
          onNewPlaylist={() => setModal({ type: 'playlist', mode: 'new' })}
          onOpenTag={(t) => go(`tag:${t}`)}
        />
      ) : (
        <TrackPage {...trackPageProps} notice={notice} emptyText="Cette liste est vide. Ajoutez des titres depuis leur menu." />
      );
  } else {
    page = (
      <SettingsView
        settings={settings}
        update={update}
        onOpenCar={() => setCarOpen(true)}
        onExport={exportLib}
        onImport={importLib}
      />
    );
  }

  // ---------- Fenêtres ----------
  const renderModal = () => {
    if (!modal) return null;
    switch (modal.type) {
      case 'menu': {
        const t = modal.track;
        return (
          <TrackMenu
            track={t}
            playlists={lib.playlists}
            folders={flattenFolders(lib.folders)}
            currentPlaylist={playlist}
            onClose={close}
            actions={{
              play: () => pb.playAt(visible, Math.max(0, visible.findIndex((x) => x.id === t.id))),
              playNext: () => pb.playNext(t),
              addToQueue: () => pb.addToQueue(t),
              toggleFav: () => {
                lib.setFavorite([t.id], !t.favorite);
                burst();
              },
              edit: () => setModal({ type: 'edit', ids: [t.id] }),
              addTo: (pid) => lib.addToPlaylist(pid, [t.id]),
              toFolder: (fid) => lib.moveToFolder([t.id], fid),
              removeFromPl: () => lib.removeFromPlaylist(playlist.id, [t.id]),
              move: (d) => lib.movePlaylistTrack(playlist.id, t.id, d),
              remove: () => deleteIds([t.id]),
            }}
          />
        );
      }
      case 'edit': {
        const editTracks = modal.ids.map((id) => byId.get(id)).filter(Boolean);
        if (!editTracks.length) return null;
        return (
          <TrackEditor
            tracks={editTracks}
            artists={lib.artists}
            allTags={allTags}
            covers={lib.covers}
            resolveArtists={lib.resolveArtistIds}
            onAddCover={lib.addCover}
            onRemoveCover={lib.removeCover}
            onClose={close}
            onSave={({ set, addArtistIds, addTags }) => {
              lib.applyEdit(modal.ids, { set, addArtistIds, addTags });
              close();
              exitSelect();
            }}
          />
        );
      }
      case 'playlist':
        return (
          <PlaylistForm
            title={modal.mode === 'new' ? 'Nouvelle liste' : 'Liste'}
            initial={modal.name || ''}
            onClose={close}
            onSubmit={(name) => {
              if (modal.mode === 'new') go(`pl:${lib.createPlaylist(name)}`);
              else lib.renamePlaylist(modal.id, name);
              close();
            }}
            onDelete={
              modal.mode === 'rename'
                ? () => {
                    if (confirm('Supprimer cette liste ? Les titres restent dans la bibliothèque.')) {
                      lib.deletePlaylist(modal.id);
                      close();
                      go('lists');
                    }
                  }
                : undefined
            }
          />
        );
      case 'folder':
        return (
          <FolderForm
            folder={modal.folder}
            folders={lib.folders}
            parentId={modal.parentId ?? null}
            onClose={close}
            onSubmit={(data) => {
              if (modal.mode === 'new') go(`folder:${lib.createFolder(data)}`);
              else lib.updateFolder(modal.folder.id, data);
              close();
            }}
            onDelete={
              modal.mode === 'edit'
                ? () => {
                    if (confirm('Supprimer ce dossier ? Ses titres et sous-dossiers remontent au niveau parent.')) {
                      lib.deleteFolder(modal.folder.id);
                      close();
                      go('folders');
                    }
                  }
                : undefined
            }
          />
        );
      case 'folder-sort':
        return (
          <SortSheet
            value={folderMode}
            onClose={close}
            onPick={(mode) => {
              lib.setFolderSort(folder.id, mode);
              close();
            }}
          />
        );
      case 'artist':
        return (
          <ArtistForm
            artist={modal.artist}
            allTags={allTags}
            onClose={close}
            onSubmit={({ name, tags }) => {
              if (modal.artist) lib.updateArtist(modal.artist.id, { name, tags });
              else lib.createArtist(name, tags);
              close();
            }}
            onDelete={
              modal.artist
                ? () => {
                    if (confirm('Supprimer cet artiste ? Il sera retiré de ses titres.')) {
                      lib.deleteArtist(modal.artist.id);
                      close();
                      if (kind === 'artist') go('artists');
                    }
                  }
                : undefined
            }
          />
        );
      case 'pick-playlist':
        return (
          <ListPicker
            title="Ajouter à une liste"
            emptyText="Créez d’abord une liste dans l’onglet Listes."
            items={lib.playlists.map((p) => ({ id: p.id, label: p.name, count: p.trackIds.length }))}
            onClose={close}
            onPick={(pid) => {
              lib.addToPlaylist(pid, selIds);
              close();
              exitSelect();
            }}
          />
        );
      case 'pick-folder':
        return (
          <ListPicker
            title="Déplacer dans un dossier"
            items={[
              { id: null, label: 'Aucun dossier' },
              ...flattenFolders(lib.folders).map((f) => ({
                id: f.id,
                label: f.name,
                icon: f.icon,
                color: getFolderColor(f.color),
                depth: f.depth,
              })),
            ]}
            onClose={close}
            onPick={(fid) => {
              lib.moveToFolder(selIds, fid);
              close();
              exitSelect();
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="app"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        lib.importFiles(e.dataTransfer.files, null);
      }}
    >
      <div className="bg-prism" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="bg-cover" aria-hidden="true" />

      <Nav tab={tab} onTab={(t) => go(TAB_HOME[t])} onImport={() => fileRef.current?.click()} />

      <div className="stage">
        <Topbar
          title={headers.title}
          large={!!headers.large}
          onBack={headers.back ? () => go(headers.back) : null}
          actions={headerActions}
        />

        <main className="content" ref={contentRef}>
          <div className="page" key={route}>
            {page}
          </div>
        </main>
      </div>

      {selecting && (
        <BulkBar
          count={selected.size}
          inPlaylist={!!playlist}
          onPlay={playSelected}
          onPlaylist={() => setModal({ type: 'pick-playlist' })}
          onFolder={() => setModal({ type: 'pick-folder' })}
          onEdit={() => setModal({ type: 'edit', ids: selIds })}
          onFav={() => lib.setFavorite(selIds, true)}
          onRemoveFromPl={() => lib.removeFromPlaylist(playlist.id, selIds)}
          onDelete={() => deleteIds(selIds)}
        />
      )}

      <MiniPlayer track={pb.current} playing={pb.playing} onOpen={openPlayer} onToggle={pb.toggle} onNext={pb.next} />

      {fullOpen && (
        <FullPlayer
          track={pb.current}
          playing={pb.playing}
          queue={pb.queue}
          index={pb.index}
          shuffle={pb.shuffle}
          repeat={pb.repeat}
          volume={pb.volume}
          mode={settings.transition}
          visualizer={settings.visualizer}
          actions={pb}
          onStorage={() => setStorageOpen(true)}
          onClose={() => setFullOpen(false)}
        />
      )}

      {carOpen && (
        <CarMode
          track={pb.current}
          playing={pb.playing}
          queue={pb.queue}
          index={pb.index}
          mode={settings.transition}
          visualizer={settings.visualizer}
          actions={pb}
          onClose={() => setCarOpen(false)}
        />
      )}

      {storageOpen && (
        <StorageSheet
          folders={lib.folders}
          countOf={countOf}
          onOpenFolder={(id) => {
            setStorageOpen(false);
            setFullOpen(false);
            go(`folder:${id}`);
          }}
          onClose={() => setStorageOpen(false)}
        />
      )}

      {renderModal()}

      {dragging && <div className="drop-overlay">Déposez vos fichiers 🎶</div>}

      <input
        ref={fileRef}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          lib.importFiles(e.target.files, pendingFolder.current);
          pendingFolder.current = null;
          e.target.value = '';
        }}
      />
      <input
        ref={folderRef}
        type="file"
        webkitdirectory=""
        directory=""
        multiple
        hidden
        onChange={(e) => {
          lib.importFolder(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
