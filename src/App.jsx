import { useEffect, useMemo, useRef, useState } from 'react';
import { useLibrary } from './hooks/useLibrary';
import { usePlayback } from './hooks/usePlayback';
import { useSettings } from './hooks/useSettings';
import Sidebar from './components/Sidebar';
import TrackList from './components/TrackList';
import TrackMenu from './components/TrackMenu';
import TrackEditor from './components/TrackEditor';
import PlaylistForm from './components/PlaylistForm';
import FolderForm from './components/FolderForm';
import ArtistForm from './components/ArtistForm';
import ListPicker from './components/ListPicker';
import ArtistsView from './components/ArtistsView';
import FolderStrip from './components/FolderStrip';
import OptionsPanel from './components/OptionsPanel';
import { MiniPlayer, FullPlayer } from './components/Player';
import { formatTotal } from './lib/format';
import { getFolderColor } from './config/folders';
import { flattenFolders, pathOf } from './lib/folderTree';
import CarMode from './components/CarMode';
import { takeSharedFiles } from './lib/share';
import { ACCEPT } from './lib/metadata';
import { burst } from './lib/burst';

const SORTERS = {
  title: (a, b) => a.title.localeCompare(b.title, 'fr'),
  artist: (a, b) => a.artist.localeCompare(b.artist, 'fr') || a.title.localeCompare(b.title, 'fr'),
  album: (a, b) => a.album.localeCompare(b.album, 'fr') || (a.trackNo ?? 0) - (b.trackNo ?? 0),
  duration: (a, b) => (a.duration || 0) - (b.duration || 0),
  added: (a, b) => b.addedAt - a.addedAt,
};

const SORT_LABELS = { title: 'Titre', artist: 'Artiste', album: 'Album', duration: 'Durée', added: 'Ajout' };

const PAGE_TITLES = { library: 'Tous les titres', favorites: 'Favoris', artists: 'Artistes', options: 'Options' };

export default function App() {
  const lib = useLibrary();
  const { settings, update } = useSettings();
  const pb = usePlayback({ crossfade: settings.crossfade, fadeSec: settings.fadeSec });
  const fileRef = useRef(null);
  const folderRef = useRef(null);
  const [carOpen, setCarOpen] = useState(false);

  // Vue : 'library' | 'favorites' | 'artists' | 'options' | 'folder:<id>' | 'artist:<id>' | 'pl:<id>' | 'tag:<nom>'
  const [view, setView] = useState('library');
  const [navOpen, setNavOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('title');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [modal, setModal] = useState(null);
  const [fullOpen, setFullOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const close = () => setModal(null);

  // Fichiers reçus via « Partager » (Android, PWA installée) : import automatique
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('shared')) return;
    history.replaceState(null, '', window.location.pathname);
    takeSharedFiles().then((files) => files.length && lib.importFiles(files));
  }, []);

  // Petite explosion de fête quand un import réussit
  useEffect(() => {
    if (lib.report?.ok) burst();
  }, [lib.report]);

  // Pistes enrichies avec le nom des artistes (affichage, lecteur, recherche)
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

  // Décomposition de la vue
  const [kind, ...rest] = view.split(':');
  const param = rest.join(':');
  const playlist = kind === 'pl' ? lib.playlists.find((p) => p.id === param) : null;
  const folder = kind === 'folder' ? lib.folders.find((f) => f.id === param) : null;
  const artist = kind === 'artist' ? artistsById.get(param) : null;
  const isList = kind !== 'artists' && kind !== 'options';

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
    let list = q
      ? base.filter((t) => [t.title, t.artist, t.album, t.genre, ...t.tags].some((v) => v && v.toLowerCase().includes(q)))
      : base;
    if (kind !== 'pl') list = [...list].sort(SORTERS[sort]); // une playlist garde son ordre
    return list;
  }, [base, query, sort, kind]);

  const totalSec = visible.reduce((s, t) => s + (t.duration || 0), 0);
  const titleText =
    playlist?.name ??
    folder?.name ??
    artist?.name ??
    (kind === 'tag' ? `#${param}` : PAGE_TITLES[kind] ?? 'Tous les titres');

  const go = (v) => {
    setView(v);
    setQuery('');
    setSelecting(false);
    setSelected(new Set());
    setNavOpen(false);
  };

  const toggleSel = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const exitSelect = () => {
    setSelecting(false);
    setSelected(new Set());
  };

  const selIds = [...selected];
  const onRowClick = (t, i) => (selecting ? toggleSel(t.id) : pb.playAt(visible, i));

  const playSelected = () => {
    const list = visible.filter((t) => selected.has(t.id));
    if (list.length) pb.playAt(list, 0);
    exitSelect();
  };

  const deleteIds = (ids) => {
    if (confirm(`Supprimer ${ids.length} titre(s) de la bibliothèque ?`)) lib.removeTracks(ids);
  };

  const editTracks = modal?.type === 'edit' ? modal.ids.map((id) => byId.get(id)).filter(Boolean) : [];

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
        lib.importFiles(e.dataTransfer.files);
      }}
    >
      <Sidebar
        open={navOpen}
        view={view}
        go={go}
        folders={lib.folders}
        playlists={lib.playlists}
        tags={allTags}
        counts={{
          all: tracks.length,
          fav: tracks.filter((t) => t.favorite).length,
          artists: lib.artists.length,
        }}
        onNewFolder={() => setModal({ type: 'folder', mode: 'new' })}
        onNewPlaylist={() => setModal({ type: 'playlist', mode: 'new' })}
        onImport={() => fileRef.current?.click()}
        onImportFolder={() => folderRef.current?.click()}
      />
      {navOpen && <div className="nav-scrim" onClick={() => setNavOpen(false)} />}

      <main className="main">
        <header className="large-title">
          <div className="top-row">
            <button className="icon-btn ghost mobile-only" onClick={() => setNavOpen(true)} aria-label="Menu">
              ☰
            </button>
            {(playlist || folder || artist || kind === 'tag') && (
              <button className="link" onClick={() => go(artist ? 'artists' : 'library')}>
                ‹ Retour
              </button>
            )}
            <div className="grow" />
            {playlist && (
              <button className="link" onClick={() => setModal({ type: 'playlist', mode: 'rename', id: playlist.id, name: playlist.name })}>
                Modifier
              </button>
            )}
            {folder && (
              <button className="link" onClick={() => setModal({ type: 'folder', mode: 'edit', folder })}>
                Modifier
              </button>
            )}
            {artist && (
              <button className="link" onClick={() => setModal({ type: 'artist', artist })}>
                Modifier
              </button>
            )}
          </div>

          <h1 className="gradient-title">{titleText}</h1>
          {folder && (
            <div className="crumbs">
              {pathOf(lib.folders, folder.id).map((f, i, arr) => (
                <span key={f.id} className="crumb-wrap">
                  <button className="crumb" onClick={() => go(`folder:${f.id}`)}>{f.name}</button>
                  {i < arr.length - 1 && <span className="crumb-sep">›</span>}
                </span>
              ))}
            </div>
          )}
          {isList && (
            <p className="muted small">
              {visible.length} titre{visible.length > 1 ? 's' : ''} · {formatTotal(totalSec)}
            </p>
          )}

          {isList && (
            <div className="toolbar">
              <input
                className="search"
                type="search"
                placeholder="Rechercher titre, artiste, tag…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {kind !== 'pl' && (
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Trier">
                  {Object.entries(SORT_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
              )}
              <button className="link" onClick={() => (selecting ? exitSelect() : setSelecting(true))}>
                {selecting ? 'OK' : 'Sélectionner'}
              </button>
            </div>
          )}
        </header>

        {kind === 'options' && <OptionsPanel settings={settings} update={update} onOpenCar={() => setCarOpen(true)} />}

        {kind === 'artists' && (
          <ArtistsView
            artists={lib.artists}
            countOf={(aid) => tracks.filter((t) => t.artistIds.includes(aid)).length}
            onOpen={(aid) => go(`artist:${aid}`)}
            onEdit={(a) => setModal({ type: 'artist', artist: a })}
            onNew={() => setModal({ type: 'artist', artist: null })}
          />
        )}

        {isList && (
          <>
            {kind === 'library' && !query && (
              <FolderStrip
                title="Dossiers"
                folders={lib.folders.filter((f) => !f.parentId)}
                countOf={(fid) => tracks.filter((t) => t.folderId === fid).length}
                onOpen={(fid) => go(`folder:${fid}`)}
                onNew={() => setModal({ type: 'folder', mode: 'new' })}
                emptyText="Créez un dossier pour ranger vos titres 📁"
              />
            )}
            {kind === 'folder' && folder && !query && (
              <FolderStrip
                title="Sous-dossiers"
                folders={lib.folders.filter((f) => f.parentId === param)}
                countOf={(fid) => tracks.filter((t) => t.folderId === fid).length}
                onOpen={(fid) => go(`folder:${fid}`)}
                onNew={() => setModal({ type: 'folder', mode: 'new', parentId: param })}
                emptyText="Aucun sous-dossier"
              />
            )}

            {lib.importing > 0 && <div className="banner">Import de {lib.importing} fichier(s)…</div>}
            {!lib.importing && lib.report && (
              <div className="banner ok" onClick={() => lib.setReport(null)}>
                ✅ {lib.report.ok} importé(s)
                {lib.report.skipped ? ` · ⚠️ ${lib.report.skipped} ignoré(s) (format non lisible ici)` : ''}
              </div>
            )}

            {visible.length > 0 ? (
              <TrackList
                tracks={visible}
                currentId={pb.current?.id}
                playing={pb.playing}
                selecting={selecting}
                selected={selected}
                onRowClick={onRowClick}
                onMore={(track) => setModal({ type: 'menu', track })}
              />
            ) : (
              <div className="empty">
                <div className="empty-emoji">🎧</div>
                <p>
                  {tracks.length
                    ? 'Aucun résultat'
                    : 'Glissez vos fichiers audio ici ou appuyez sur « Importer »'}
                </p>
              </div>
            )}
          </>
        )}
      </main>

      {selecting && (
        <div className="bulk">
          <button disabled={!selIds.length} onClick={playSelected}>▶ Lire</button>
          <button disabled={!selIds.length} onClick={() => setModal({ type: 'pick-playlist' })}>+ Playlist</button>
          <button disabled={!selIds.length} onClick={() => setModal({ type: 'pick-folder' })}>📁 Dossier</button>
          <button disabled={!selIds.length} onClick={() => setModal({ type: 'edit', ids: selIds })}>Modifier</button>
          <button disabled={!selIds.length} onClick={() => lib.setFavorite(selIds, true)}>★</button>
          {playlist && (
            <button disabled={!selIds.length} onClick={() => lib.removeFromPlaylist(playlist.id, selIds)}>
              Retirer
            </button>
          )}
          <button className="danger" disabled={!selIds.length} onClick={() => deleteIds(selIds)}>
            Supprimer
          </button>
        </div>
      )}

      <MiniPlayer pb={pb} onOpen={() => (settings.carMode ? setCarOpen(true) : setFullOpen(true))} />
      {fullOpen && <FullPlayer pb={pb} onClose={() => setFullOpen(false)} />}
      {carOpen && <CarMode pb={pb} onClose={() => setCarOpen(false)} />}

      {modal?.type === 'menu' && (
        <TrackMenu
          track={modal.track}
          playlists={lib.playlists}
          folders={flattenFolders(lib.folders)}
          currentPlaylist={playlist}
          onClose={close}
          actions={{
            play: () => pb.playAt(visible, Math.max(0, visible.findIndex((x) => x.id === modal.track.id))),
            playNext: () => pb.playNext(modal.track),
            addToQueue: () => pb.addToQueue(modal.track),
            toggleFav: () => {
              lib.setFavorite([modal.track.id], !modal.track.favorite);
              burst();
            },
            edit: () => setModal({ type: 'edit', ids: [modal.track.id] }),
            addTo: (pid) => lib.addToPlaylist(pid, [modal.track.id]),
            toFolder: (fid) => lib.moveToFolder([modal.track.id], fid),
            removeFromPl: () => lib.removeFromPlaylist(playlist.id, [modal.track.id]),
            move: (d) => lib.movePlaylistTrack(playlist.id, modal.track.id, d),
            remove: () => deleteIds([modal.track.id]),
          }}
        />
      )}

      {modal?.type === 'edit' && editTracks.length > 0 && (
        <TrackEditor
          tracks={editTracks}
          artists={lib.artists}
          allTags={allTags}
          resolveArtists={lib.resolveArtistIds}
          onClose={close}
          onSave={({ set, addArtistIds, addTags }) => {
            lib.applyEdit(modal.ids, { set, addArtistIds, addTags });
            close();
            exitSelect();
          }}
        />
      )}

      {modal?.type === 'playlist' && (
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
                    go('library');
                  }
                }
              : undefined
          }
        />
      )}

      {modal?.type === 'folder' && (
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
                  if (confirm('Supprimer ce dossier ? Les titres seront déplacés à la racine.')) {
                    lib.deleteFolder(modal.folder.id);
                    close();
                    go('library');
                  }
                }
              : undefined
          }
        />
      )}

      {modal?.type === 'artist' && (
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
      )}

      {modal?.type === 'pick-playlist' && (
        <ListPicker
          title="Ajouter à une playlist"
          emptyText="Créez d’abord une playlist dans la barre latérale."
          items={lib.playlists.map((p) => ({ id: p.id, label: p.name, count: p.trackIds.length }))}
          onClose={close}
          onPick={(pid) => {
            lib.addToPlaylist(pid, selIds);
            close();
            exitSelect();
          }}
        />
      )}

      {modal?.type === 'pick-folder' && (
        <ListPicker
          title="Déplacer dans un dossier"
          items={[
            { id: null, label: 'Aucun dossier' },
            ...flattenFolders(lib.folders).map((f) => ({ id: f.id, label: f.name, icon: f.icon, color: getFolderColor(f.color), depth: f.depth })),
          ]}
          onClose={close}
          onPick={(fid) => {
            lib.moveToFolder(selIds, fid);
            close();
            exitSelect();
          }}
        />
      )}

      {dragging && <div className="drop-overlay">Déposez vos fichiers audio 🎶</div>}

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
      <input
        ref={fileRef}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          lib.importFiles(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
