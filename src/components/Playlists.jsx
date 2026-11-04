import { useState } from 'react';
import { Empty, Glyph, Mascot, PageHeader, SortableList } from './ui.jsx';
import { TrackRow, TrackRows } from './Library.jsx';
import { PlaylistCard } from './Home.jsx';
import { formatDuration, sortTracks } from '../lib/core.js';

function ruleSummary(r = {}) {
  const parts = [];
  if (r.fav) parts.push('favoris');
  if (r.unheard) parts.push('jamais écoutés');
  if (r.genre) parts.push(`genre « ${r.genre} »`);
  if (r.tags?.length) parts.push(r.tags.map((t) => `#${t}`).join(' '));
  if (r.moods?.length) parts.push(`${r.moods.length} humeur(s)`);
  return parts.length ? parts.join(' · ') : 'tous les titres';
}

export default function Playlists({ ctx, playlistId }) {
  const [ordering, setOrdering] = useState(false);
  const [sort, setSort] = useState('custom');

  if (!playlistId) {
    return (
      <div className="page">
        <PageHeader
          title="Playlists"
          subtitle="Manuelles, intelligentes (règles) ou aléatoires."
          actions={
            <button type="button" className="btn btn--lime btn--sm" onClick={() => ctx.openSheet({ type: 'playlist' })}>
              <Glyph name="plus" size={18} /> Nouvelle
            </button>
          }
        />
        {ctx.playlists.length ? (
          <div className="playlist-grid">
            {ctx.playlists.map((p) => (
              <PlaylistCard key={p.id} p={p} ctx={ctx} onClick={() => ctx.go({ name: 'playlist', id: p.id })} />
            ))}
          </div>
        ) : (
          <Empty title="Aucune playlist" text="Crée ta première liste : à la main, avec des règles, ou au hasard.">
            <button type="button" className="btn btn--lime" onClick={() => ctx.openSheet({ type: 'playlist' })}>
              <Glyph name="plus" size={18} /> Créer une playlist
            </button>
          </Empty>
        )}
      </div>
    );
  }

  const pl = ctx.playlists.find((p) => p.id === playlistId);
  if (!pl) {
    return (
      <div className="page">
        <Empty title="Playlist introuvable" text="Elle a peut-être été supprimée." />
      </div>
    );
  }

  const isSmart = pl.kind === 'smart';
  const raw = ctx.playlistTracks(pl);
  const items = isSmart ? sortTracks(raw, sort === 'custom' ? 'recent' : sort) : raw;
  const playable = items.filter((t) => t.type !== 'video');
  const ids = playable.map((t) => t.id);
  const total = items.reduce((s, t) => s + (t.duration || 0), 0);
  const plays = ctx.history.filter((h) => items.some((t) => t.id === h.id)).length;
  const img = pl.imageId ? ctx.imgUrl(pl.imageId) : null;
  const shownSorted = !isSmart && sort !== 'custom' ? sortTracks(items, sort) : items;

  return (
    <div className="page" style={{ '--c': pl.color || '#00E5FF' }}>
      <PageHeader title="" color={pl.color} onBack={() => ctx.go({ name: 'playlists' })} actions={null} />

      <section className="pl-hero">
        <div className="pl-art">
          {img ? <img src={img} alt="" /> : isSmart ? <Glyph name="wand" size={48} /> : <Mascot size={96} mood={ctx.playing && items.some((t) => t.id === ctx.currentId) ? 'playing' : 'idle'} />}
          <span className="pl-sheen" aria-hidden="true" />
        </div>
        <div className="pl-info">
          <h1>{pl.name}</h1>
          {pl.description && <p className="pl-desc">{pl.description}</p>}
          <p>
            {items.length} titre{items.length > 1 ? 's' : ''} · {formatDuration(total)} · {plays} lecture{plays > 1 ? 's' : ''}
            {isSmart ? ` · règles : ${ruleSummary(pl.rules)}` : ''}
          </p>
          <div className="pl-actions">
            <button type="button" className="btn btn--sun" disabled={!ids.length} onClick={() => ctx.activate(ids[0], ids)}>
              <Glyph name="play" size={16} /> Lire
            </button>
            <button type="button" className="btn btn--ghost btn--sm" disabled={!ids.length} onClick={() => ctx.playShuffled(ids)}>
              <Glyph name="shuffle" size={16} /> Aléatoire
            </button>
            {!isSmart && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => ctx.openSheet({ type: 'pick', kind: 'playlist', id: pl.id })}>
                <Glyph name="plus" size={16} /> Titres
              </button>
            )}
            {!isSmart && (
              <button type="button" className={`ico-btn${ordering ? ' is-active' : ''}`} onClick={() => setOrdering(!ordering)} aria-label="Changer l’ordre">
                <Glyph name="sort" size={18} />
              </button>
            )}
            <button type="button" className="ico-btn" onClick={() => ctx.openSheet({ type: 'playlist', id: pl.id })} aria-label="Modifier la playlist">
              <Glyph name="pencil" size={18} />
            </button>
          </div>
        </div>
      </section>

      <div className="toolbar toolbar--wrap">
        <div className="seg" role="tablist" aria-label="Trier">
          {[
            { id: 'custom', label: isSmart ? 'Récents' : 'Ordre' },
            { id: 'title', label: 'Titre' },
            { id: 'artist', label: 'Artiste' },
            { id: 'duration', label: 'Durée' },
          ].map((s) => (
            <button key={s.id} type="button" role="tab" aria-selected={sort === s.id} className={`seg-btn${sort === s.id ? ' is-on' : ''}`} onClick={() => setSort(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <Empty small text={isSmart ? 'Aucun titre ne respecte ces règles pour l’instant.' : 'Playlist vide. Touche « Titres » pour en ajouter.'} />
      ) : ordering && !isSmart && sort === 'custom' ? (
        <>
          <p className="hint reorder-hint">Glisse pour changer l’ordre d’écoute.</p>
          <SortableList items={items} getKey={(t) => t.id} onMove={(from, to) => ctx.movePlaylistTrack(pl.id, from, to)} render={(t, i) => <TrackRow track={t} ctx={ctx} index={i} onPlay={() => ctx.activate(t.id, ids)} trailing={null} />} />
        </>
      ) : (
        <TrackRows
          list={sort === 'custom' ? items : shownSorted}
          ctx={ctx}
          playIds={ids}
          showDuration={sort === 'duration'}
          extraTrailing={
            isSmart
              ? () => null
              : (t) => (
                  <button type="button" className="ico-btn sm" onClick={() => ctx.togglePlaylistTrack(pl.id, t.id)} aria-label={`Retirer ${t.title}`}>
                    <Glyph name="close" size={16} />
                  </button>
                )
          }
        />
      )}
    </div>
  );
}
