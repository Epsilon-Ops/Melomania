import { useMemo } from 'react';
import { findDuplicates, splitArtists, sortTracks } from '../lib/core.js';
import { Cover, Empty, Glyph, PageHeader } from './ui.jsx';
import { TrackRows } from './Library.jsx';

// Regroupe les titres par album ou par artiste (un titre peut avoir plusieurs artistes).
export function groupBy(tracks, keyFn) {
  const map = new Map();
  tracks.forEach((t) => {
    if (t.type === 'video') return;
    keyFn(t).forEach((k) => {
      if (!k) return;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(t);
    });
  });
  return [...map.entries()].map(([name, list]) => ({ name, tracks: list }));
}

const albumKeys = (t) => [t.album?.trim()];
const artistKeys = (t) => splitArtists(t.artists);

function Collection({ items, ctx, onOpen, emptyText }) {
  if (!items.length) return <Empty title={emptyText} text="Ajoute un album ou un artiste à tes titres pour les retrouver ici." />;
  return (
    <div className="album-grid">
      {items.map((g) => (
        <button key={g.name} type="button" className="album-card" onClick={() => onOpen(g.name)}>
          <span className="album-art">
            {ctx.coverOf(g.tracks[0]) ? <img src={ctx.coverOf(g.tracks[0])} alt="" loading="lazy" /> : <Cover track={g.tracks[0]} size="lg" />}
          </span>
          <strong className="truncate">{g.name}</strong>
          <small>{g.tracks.length} titre{g.tracks.length > 1 ? 's' : ''}</small>
        </button>
      ))}
    </div>
  );
}

export function AlbumsPage({ ctx }) {
  const albums = useMemo(() => groupBy(ctx.tracks.filter((t) => !t.hidden || ctx.showHidden), albumKeys).sort((a, b) => a.name.localeCompare(b.name, 'fr')), [ctx.tracks, ctx.showHidden]);
  return (
    <div className="page">
      <PageHeader title="Albums" subtitle={`${albums.length} album${albums.length > 1 ? 's' : ''}`} />
      <Collection items={albums} ctx={ctx} onOpen={(name) => ctx.go({ name: 'album', id: name })} emptyText="Aucun album" />
    </div>
  );
}

export function ArtistsPage({ ctx }) {
  const artists = useMemo(() => groupBy(ctx.tracks.filter((t) => !t.hidden || ctx.showHidden), artistKeys).sort((a, b) => a.name.localeCompare(b.name, 'fr')), [ctx.tracks, ctx.showHidden]);
  return (
    <div className="page">
      <PageHeader title="Artistes" subtitle={`${artists.length} artiste${artists.length > 1 ? 's' : ''}`} />
      <Collection items={artists} ctx={ctx} onOpen={(name) => ctx.go({ name: 'artist', id: name })} emptyText="Aucun artiste" />
    </div>
  );
}

// Page d'un album ou d'un artiste : liste et lecture.
export function CollectionDetail({ ctx, kind, name }) {
  const keyFn = kind === 'album' ? albumKeys : artistKeys;
  const list = useMemo(() => {
    const found = groupBy(ctx.tracks, keyFn).find((g) => g.name === name);
    return found ? sortTracks(found.tracks.filter((t) => ctx.showHidden || !t.hidden), 'album') : [];
  }, [ctx.tracks, ctx.showHidden, kind, name]);
  const playable = list.filter((t) => t.type !== 'video');
  const ids = playable.map((t) => t.id);
  const total = list.reduce((s, t) => s + (t.duration || 0), 0);
  return (
    <div className="page">
      <PageHeader
        title={name}
        subtitle={`${kind === 'album' ? 'Album' : 'Artiste'} · ${list.length} titre${list.length > 1 ? 's' : ''}${total ? ` · ${Math.round(total / 60)} min` : ''}`}
        onBack={() => ctx.go({ name: kind === 'album' ? 'albums' : 'artists' })}
        actions={
          ids.length ? (
            <>
              <button type="button" className="btn btn--sun btn--sm" onClick={() => ctx.activate(ids[0], ids)}>
                <Glyph name="play" size={16} /> Lire
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => ctx.playShuffled(ids)}>
                <Glyph name="shuffle" size={16} /> Aléatoire
              </button>
            </>
          ) : null
        }
      />
      <TrackRows list={list} ctx={ctx} playIds={ids} />
    </div>
  );
}

// Titres en double : même nom et mêmes artistes.
export function DuplicatesPage({ ctx }) {
  const groups = useMemo(() => findDuplicates(ctx.tracks), [ctx.tracks]);
  return (
    <div className="page">
      <PageHeader title="Doublons" subtitle="Titres au même nom et aux mêmes artistes. Garde celui que tu préfères." onBack={() => ctx.go({ name: 'more' })} />
      {groups.length === 0 ? (
        <Empty title="Aucun doublon" text="Ta bibliothèque est propre." mascot={false} small />
      ) : (
        groups.map((g) => (
          <section key={g[0].id + g.length} className="section">
            <h2 className="h-small">{g[0].title} · {g[0].artists}</h2>
            <ol className="track-list">
              {g.map((t) => (
                <li key={t.id} className="dup-row">
                  <span className="truncate">{t.type === 'video' ? 'Vidéo' : t.type === 'youtube' ? 'YouTube' : 'Fichier'} · ajouté le {new Date(t.addedAt ?? 0).toLocaleDateString('fr-FR')} · {Math.round(t.duration || 0)} s</span>
                  <button type="button" className="btn btn--dark btn--sm" onClick={() => ctx.removeTrack(t.id)}>
                    Mettre à la corbeille
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
    </div>
  );
}

// Corbeille : suppression annulable pendant 24 heures.
export function TrashPage({ ctx }) {
  const items = ctx.trash;
  const left = (at) => {
    const h = Math.max(0, Math.round((at + 24 * 3600 * 1000 - Date.now()) / 3600000));
    return h ? `${h} h restantes` : 'bientôt supprimé';
  };
  return (
    <div className="page">
      <PageHeader title="Corbeille" subtitle="Les titres supprimés restent 24 heures avant d'être effacés définitivement." onBack={() => ctx.go({ name: 'more' })} />
      {items.length === 0 ? (
        <Empty title="Corbeille vide" text="Rien à restaurer." mascot={false} small />
      ) : (
        <ol className="track-list">
          {items.map((it) => (
            <li key={it.track.id} className="dup-row">
              <span className="truncate">{it.track.title} <small>· {left(it.at)}</small></span>
              <div className="page-actions">
                <button type="button" className="btn btn--lime btn--sm" onClick={() => ctx.restoreTrack(it.track.id)}>
                  <Glyph name="restore" size={16} /> Restaurer
                </button>
                <button type="button" className="btn btn--dark btn--sm" onClick={() => ctx.purgeTrack(it.track.id)}>
                  Effacer
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
