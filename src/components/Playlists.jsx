import { useState } from 'react';
import { Empty, Glyph, Mascot, PageHeader, SortableList } from './ui.jsx';
import { TrackRow, TrackRows } from './Library.jsx';
import { PlaylistCard } from './Home.jsx';

export default function Playlists({ ctx, playlistId }) {
  const [ordering, setOrdering] = useState(false);

  if (!playlistId) {
    return (
      <div className="page">
        <PageHeader
          title="Playlists"
          subtitle="Des listes à ton image, avec leur pochette et leur ordre d’écoute."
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
          <Empty title="Aucune playlist" text="Crée ta première liste, choisis sa couleur et sa pochette, puis ajoute des titres." >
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

  const items = pl.trackIds.map((id) => ctx.byId.get(id)).filter(Boolean);
  const playIds = items.filter((t) => t.type !== 'video').map((t) => t.id);
  const img = pl.imageId ? ctx.imgUrl(pl.imageId) : null;
  const total = items.reduce((s, t) => s + (t.duration || 0), 0);

  return (
    <div className="page" style={{ '--c': pl.color || '#00E5FF' }}>
      <PageHeader title="" color={pl.color} onBack={() => ctx.go({ name: 'playlists' })} actions={null} />

      <section className="pl-hero">
        <div className="pl-art">
          {img ? <img src={img} alt="" /> : <Mascot size={96} mood={ctx.playing && items.some((t) => t.id === ctx.currentId) ? 'playing' : 'idle'} />}
          <span className="pl-sheen" aria-hidden="true" />
        </div>
        <div className="pl-info">
          <h1>{pl.name}</h1>
          <p>
            {items.length} titre{items.length > 1 ? 's' : ''}
            {total ? ` · ${Math.round(total / 60)} min` : ''}
          </p>
          <div className="pl-actions">
            <button type="button" className="btn btn--sun" disabled={!playIds.length} onClick={() => ctx.activate(playIds[0], playIds)}>
              <Glyph name="play" size={16} /> Lire
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => ctx.openSheet({ type: 'pick', kind: 'playlist', id: pl.id })}>
              <Glyph name="plus" size={16} /> Titres
            </button>
            <button type="button" className={`ico-btn${ordering ? ' is-active' : ''}`} onClick={() => setOrdering(!ordering)} aria-label="Changer l’ordre">
              <Glyph name="sort" size={18} />
            </button>
            <button type="button" className="ico-btn" onClick={() => ctx.openSheet({ type: 'playlist', id: pl.id })} aria-label="Modifier la playlist">
              <Glyph name="pencil" size={18} />
            </button>
          </div>
        </div>
      </section>

      {items.length === 0 ? (
        <Empty small text="Playlist vide. Touche « Titres » pour en ajouter." />
      ) : ordering ? (
        <>
          <p className="hint reorder-hint">Glisse pour changer l’ordre d’écoute.</p>
          <SortableList
            items={items}
            getKey={(t) => t.id}
            onMove={(from, to) => ctx.movePlaylistTrack(pl.id, from, to)}
            render={(t, i) => <TrackRow track={t} ctx={ctx} index={i} onPlay={() => ctx.activate(t.id, playIds)} trailing={null} />}
          />
        </>
      ) : (
        <TrackRows
          list={items}
          ctx={ctx}
          playIds={playIds}
          extraTrailing={(t) => (
            <button type="button" className="ico-btn sm" onClick={() => ctx.togglePlaylistTrack(pl.id, t.id)} aria-label={`Retirer ${t.title}`}>
              <Glyph name="close" size={16} />
            </button>
          )}
        />
      )}
    </div>
  );
}
