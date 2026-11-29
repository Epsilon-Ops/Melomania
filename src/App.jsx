import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLibrary } from './hooks/useLibrary';
import { usePlayback } from './hooks/usePlayback';
import { useSettings } from './hooks/useSettings';
import Header from './components/Header';
import TabBar from './components/TabBar';
import MiniPlayer from './components/MiniPlayer';
import FullPlayer from './components/FullPlayer';
import CarMode from './components/CarMode';
import TrackList from './components/TrackList';
import BulkBar from './components/BulkBar';
import ListsView from './components/ListsView';
import ArtistsView from './components/ArtistsView';
import FolderStrip from './components/FolderStrip';
import OptionsPanel from './components/OptionsPanel';
import TrackMenu from './components/TrackMenu';
import TrackEditor from './components/TrackEditor';
import PlaylistForm from './components/PlaylistForm';
import FolderForm from './components/FolderForm';
import ArtistForm from './components/ArtistForm';
import ListPicker from './components/ListPicker';
import StorageSheet from './components/StorageSheet';
import { flattenFolders } from './lib/folderTree';
import { formatTotal } from './lib/format';
import { getFolderColor } from './config/folders';
import { takeSharedFiles } from './lib/share';
import { ACCEPT } from './lib/metadata';
import { burst } from './lib/burst';
import { SORTERS, SORT_LABELS, FOLDER_SORT_LABELS, applyManual } from './lib/sorting';

const TITLES = {
  library: 'Musique',
  favorites: 'Favoris',
  artists: 'Artistes',
  folders: 'Dossiers',
  lists: 'Listes',
  options: 'Réglages',
};
const TAB_HOME = { music: 'library', folders: 'folders', lists: 'lists', settings: 'options' };
const TAB_OF = { folders: 'folders', folder: 'folders', lists: 'lists', pl: 'lists', tag: 'lists', options: 'settings' };
const MUSIC_CHIPS = [
  ['library', 'Titres'],
  ['favorites', 'Favoris'],
  ['artists', 'Artistes'],
];

export default function App() {
  const lib = useLibrary();
  const { settings, update } = useSettings();
  const pb = usePlayback({ crossfade: settings.crossfade, fadeSec: settings.fadeSec });

  const fileRef = useRef(null);
  const folderRef = useRef(null);
  const pendingFolder = useRef(null);
  const contentRef = useRef(null);

  // Route : 'library' | 'favorites' | 'artists' | 'artist:<id>' | 'folders' | 'folder:<id>'
  //         | 'lists' | 'pl:<id>' | 'tag:<nom>' | 'options'
  const [route, setRoute] = useState('library');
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
  const tab = TAB_OF[kind] ?? 'music';

  const go = useCallback((r) => {
    setRoute(r);
    setQuery('');
    setSearching(false);
    setSelecting(false);
    setSelected(new Set());
    contentRef.current?.scrollTo({ top: 0 });
  }, []);

  const close = useCallback(() => setModal(null), []);

  // Fichiers reçus via « Partager » : import automatique au lancement
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('shared')) return;
    history.replaceState(null, '', window.location.pathname);
    takeSharedFiles().then((files) => files.length && lib.importFiles(files));
  }, []);

  // Petite fête visuelle quand un import réussit
  useEffect(() => {
    if (lib.report?.ok) burst();
  }, [lib.report]);

  // Données dérivées (mémoïsées : elles ne sont recalculées que si la bibliothèque change)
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

  // Réordonnancement (glisser) : on reconstruit l'ordre complet et on le sauvegarde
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

  // Raccourci clavier : Espace = lecture / pause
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

  const countOfFolder = (fid) => tracks.filter((t) => t.folderId === fid).length;

  // ---------- Contenus par onglet ----------

  const listBlock = (extra) => (
    <>
      {extra}
      <div className="toolbar">
        {searching ? (
          <input
            autoFocus
            className="search"
            type="search"
            placeholder="Titre, artiste, tag…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        ) : (
          <span className="count">
            {visible.length} titre(s) · {formatTotal(totalSec)}
          </span>
        )}
        <button className="ib" aria-label="Rechercher" aria-pressed={searching} onClick={() => setSearching((s) => !s)}>
          ⌕
        </button>
        {kind !== 'pl' && (
          <select
            className="sel"
            aria-label="Trier"
            value={kind === 'folder' ? folderMode : sort}
            onChange={(e) => (kind === 'folder' ? lib.setFolderSort(folder.id, e.target.value) : setSort(e.target.value))}
          >
            {Object.entries(kind === 'folder' ? FOLDER_SORT_LABELS : SORT_LABELS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        )}
        <button
          className={`ib ${selecting ? 'on' : ''}`}
          aria-label="Sélection multiple"
          aria-pressed={selecting}
          onClick={() => (selecting ? exitSelect() : setSelecting(true))}
        >
          ☑
        </button>
      </div>

      {selecting && (
        <div className="sel-all">
          <button className="btn small" onClick={() => setSelected(new Set(visible.map((t) => t.id)))}>
            Tout sélectionner
          </button>
          <button className="btn small alt" onClick={() => setSelected(new Set())}>
            Tout désélectionner
          </button>
        </div>
      )}
      {lib.importing > 0 && <div className="banner">Import de {lib.importing} fichier(s)…</div>}
      {!lib.importing && lib.report && (
        <button className="banner ok" onClick={() => lib.setReport(null)}>
          ✅ {lib.report.ok} importé(s)
          {lib.report.skipped ? ` · ⚠️ ${lib.report.skipped} ignoré(s), format non lisible` : ''}
        </button>
      )}

      {visible.length > 0 ? (
        <TrackList
          tracks={visible}
          currentId={pb.current?.id}
          playing={pb.playing}
          selecting={selecting}
          selected={selected}
          onRowClick={onRowClick}
          onMore={onMore}
          reorderable={reorderable}
          onReorder={onReorder}
        />
      ) : (
        <div className="empty">
          <div className="empty-gem" aria-hidden="true">◆</div>
          <p>{tracks.length || lib.tracks.length ? 'Aucun résultat' : 'Ajoutez vos fichiers audio ou vidéo pour commencer'}</p>
        </div>
      )}
    </>
  );

  const musicTab = () => (
    <>
      {kind !== 'artist' && (
        <div className="chips-row" role="tablist">
          {MUSIC_CHIPS.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={kind === id} className={`pill ${kind === id ? 'on' : ''}`} onClick={() => go(id)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {kind === 'artists' ? (
        <ArtistsView
          artists={lib.artists}
          countOf={(aid) => tracks.filter((t) => t.artistIds.includes(aid)).length}
          onOpen={(aid) => go(`artist:${aid}`)}
          onEdit={(a) => setModal({ type: 'artist', artist: a })}
          onNew={() => setModal({ type: 'artist', artist: null })}
        />
      ) : (
        listBlock()
      )}
    </>
  );

  const foldersTab = () => {
    if (kind === 'folder' && folder) {
      const subs = lib.folders.filter((f) => f.parentId === folder.id);
      return listBlock(
        <>
          <FolderStrip
            title="Sous-dossiers"
            folders={subs}
            countOf={countOfFolder}
            onOpen={(fid) => go(`folder:${fid}`)}
            onNew={() => setModal({ type: 'folder', mode: 'new', parentId: folder.id })}
            emptyText="Aucun sous-dossier"
          />
          <div className="actions-row">
            <button
              className="btn small"
              onClick={() => {
                pendingFolder.current = folder.id;
                fileRef.current?.click();
              }}
            >
              + Ajouter des titres
            </button>
            <button className="btn small alt" onClick={() => setModal({ type: 'folder', mode: 'edit', folder })}>
              Modifier
            </button>
          </div>
        </>
      );
    }
    const roots = lib.folders.filter((f) => !f.parentId);
    return (
      <>
        <FolderStrip
          title="Vos dossiers"
          folders={roots}
          countOf={countOfFolder}
          onOpen={(fid) => go(`folder:${fid}`)}
          onNew={() => setModal({ type: 'folder', mode: 'new' })}
          emptyText="Créez un dossier pour ranger vos titres"
        />
        <button className="btn alt wide mt" onClick={() => folderRef.current?.click()}>
          📁 Importer un dossier entier
        </button>
      </>
    );
  };

  const listsTab = () =>
    kind === 'lists' ? (
      <ListsView
        playlists={lib.playlists}
        tags={allTags}
        onOpenPlaylist={(id) => go(`pl:${id}`)}
        onNewPlaylist={() => setModal({ type: 'playlist', mode: 'new' })}
        onOpenTag={(t) => go(`tag:${t}`)}
      />
    ) : (
      listBlock()
    );

  const content = {
    music: musicTab,
    folders: foldersTab,
    lists: listsTab,
    settings: () => <OptionsPanel settings={settings} update={update} onOpenCar={() => setCarOpen(true)} />,
  }[tab]();

  // En-tête
  const title = playlist?.name ?? folder?.name ?? artist?.name ?? (kind === 'tag' ? `#${param}` : TITLES[kind] ?? TITLES.library);
  const backTo =
    kind === 'folder' ? (folder?.parentId ? `folder:${folder.parentId}` : 'folders') : kind === 'artist' ? 'artists' : kind === 'pl' || kind === 'tag' ? 'lists' : null;
  const headerEdit =
    (folder && <button className="hdr-btn" aria-label="Modifier le dossier" onClick={() => setModal({ type: 'folder', mode: 'edit', folder })}>✎</button>) ||
    (playlist && <button className="hdr-btn" aria-label="Modifier la playlist" onClick={() => setModal({ type: 'playlist', mode: 'rename', id: playlist.id, name: playlist.name })}>✎</button>) ||
    (artist && <button className="hdr-btn" aria-label="Modifier l’artiste" onClick={() => setModal({ type: 'artist', artist })}>✎</button>) ||
    null;

  // ---------- Fenêtres modales ----------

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
            resolveArtists={lib.resolveArtistIds}
            covers={lib.covers}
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
            title={modal.mode === 'new' ? 'Nouvelle playlist' : 'Playlist'}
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
                    if (confirm('Supprimer cette playlist ? Les titres restent dans la bibliothèque.')) {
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
            title="Ajouter à une playlist"
            emptyText="Créez d’abord une playlist dans l’onglet Listes."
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
      <TabBar tab={tab} onTab={(t) => go(TAB_HOME[t])} />

      <div className="shell">
        <Header
          title={title}
          subtitle={kind === 'library' ? `${tracks.length} titre(s)` : undefined}
          onBack={backTo ? () => go(backTo) : null}
          actions={headerEdit}
        />

        <main className="content" ref={contentRef}>
          {content}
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

      <MiniPlayer
        track={pb.current}
        playing={pb.playing}
        onOpen={() => (settings.carMode ? setCarOpen(true) : setFullOpen(true))}
        onToggle={pb.toggle}
        onNext={pb.next}
      />
      {fullOpen && (
        <FullPlayer
          track={pb.current}
          playing={pb.playing}
          queue={pb.queue}
          index={pb.index}
          shuffle={pb.shuffle}
          repeat={pb.repeat}
          volume={pb.volume}
          actions={pb}
          onStorage={() => setStorageOpen(true)}
          onClose={() => setFullOpen(false)}
        />
      )}
      {carOpen && <CarMode track={pb.current} playing={pb.playing} actions={pb} onClose={() => setCarOpen(false)} />}
      {storageOpen && (
        <StorageSheet
          folders={lib.folders}
          countOf={countOfFolder}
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
