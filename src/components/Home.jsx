import { useMemo } from 'react';
import { Cover, Empty, Glyph, Mascot, PageHeader } from './ui.jsx';
import { TrackRows } from './Library.jsx';
import { FolderCard } from './Folders.jsx';

export function PlaylistCard({ p, ctx, onClick }) {
  const count = p.trackIds.filter((id) => ctx.byId.has(id)).length;
  const img = p.imageId ? ctx.imgUrl(p.imageId) : null;
  return (
    <button type="button" className="playlist-card" style={{ '--c': p.color || '#00E5FF' }} onClick={onClick}>
      <span className="playlist-art">
        {img ? <img src={img} alt="" loading="lazy" /> : <Glyph name={p.icon || 'list'} size={30} />}
      </span>
      <strong>{p.name}</strong>
      <small>
        {count} titre{count > 1 ? 's' : ''}
      </small>
    </button>
  );
}

export default function Home({ ctx }) {
  const recent = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const h of ctx.history) {
      if (seen.has(h.id)) continue;
      const t = ctx.byId.get(h.id);
      if (!t || t.type === 'video') continue;
      seen.add(h.id);
      out.push(t);
      if (out.length >= 10) break;
    }
    return out;
  }, [ctx.history, ctx.byId]);

  const favs = ctx.tracks.filter((t) => t.fav && t.type !== 'video');
  const added = [...ctx.tracks].sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0)).slice(0, 5);
  const rootFolders = ctx.folders.filter((f) => !f.parentId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const hasTracks = ctx.tracks.length > 0;
  const playIds = ctx.tracks.filter((t) => t.type !== 'video').map((t) => t.id);

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-mascot">
          <Mascot size={92} mood={ctx.playing ? 'playing' : 'idle'} />
        </div>
        <div>
          <h1>Que veux-tu écouter ?</h1>
          <p>Tes titres, tes dossiers, tes humeurs. Tout reste sur ton appareil.</p>
        </div>
      </section>

      <div className="quick">
        <button type="button" className="btn btn--sky" onClick={() => ctx.openSheet({ type: 'youtube' })}>
          <Glyph name="youtube" size={20} /> Lien YouTube
        </button>
        <button type="button" className="btn btn--lime" onClick={() => ctx.openSheet({ type: 'add' })}>
          <Glyph name="upload" size={18} /> Importer
        </button>
        <button type="button" className="btn btn--sun" onClick={() => ctx.openSheet({ type: 'folder', parentId: null })}>
          <Glyph name="folder" size={18} /> Dossier
        </button>
      </div>

      {!hasTracks && (
        <Empty title="Ton studio est vide" text="Importe un fichier ou colle un lien YouTube. Mélo t’attend." />
      )}

      {recent.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Reprendre</h2>
            <button type="button" className="link-btn" onClick={() => ctx.go({ name: 'history' })}>
              Historique
            </button>
          </div>
          <div className="rail">
            {recent.map((t) => (
              <button key={t.id} type="button" className="rail-card" onClick={() => ctx.activate(t.id, recent.map((x) => x.id))}>
                <Cover track={t} url={ctx.coverOf(t)} size="md" />
                <strong>{t.title}</strong>
                <small>{t.artists}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {favs.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Favoris</h2>
            <button type="button" className="link-btn" onClick={() => ctx.go({ name: 'favorites' })}>
              Tout voir
            </button>
          </div>
          <div className="rail">
            {favs.slice(0, 12).map((t) => (
              <button key={t.id} type="button" className="rail-card" onClick={() => ctx.activate(t.id, favs.map((x) => x.id))}>
                <Cover track={t} url={ctx.coverOf(t)} size="md" />
                <strong>{t.title}</strong>
                <small>{t.artists}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {ctx.playlists.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Playlists</h2>
            <button type="button" className="link-btn" onClick={() => ctx.go({ name: 'playlists' })}>
              Toutes
            </button>
          </div>
          <div className="rail">
            {ctx.playlists.map((p) => (
              <PlaylistCard key={p.id} p={p} ctx={ctx} onClick={() => ctx.go({ name: 'playlist', id: p.id })} />
            ))}
          </div>
        </section>
      )}

      {rootFolders.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Dossiers</h2>
            <button type="button" className="link-btn" onClick={() => ctx.go({ name: 'folders' })}>
              Tout voir
            </button>
          </div>
          <div className="rail">
            {rootFolders.map((f) => (
              <FolderCard
                key={f.id}
                folder={f}
                count={f.trackIds.length}
                onClick={() => ctx.go({ name: 'folder', id: f.id })}
              />
            ))}
          </div>
        </section>
      )}

      {hasTracks && (
        <section className="section">
          <div className="section-head">
            <h2>Humeurs</h2>
            <button type="button" className="link-btn" onClick={() => ctx.go({ name: 'moods' })}>
              Gérer
            </button>
          </div>
          <MoodGrid ctx={ctx} limit={6} />
        </section>
      )}

      {added.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Ajoutés récemment</h2>
            <button type="button" className="link-btn" onClick={() => ctx.go({ name: 'library' })}>
              Bibliothèque
            </button>
          </div>
          <TrackRows list={added} ctx={ctx} playIds={playIds} />
        </section>
      )}
    </div>
  );
}

function MoodGrid({ ctx, limit }) {
  const list = limit ? ctx.moods.slice(0, limit) : ctx.moods;
  return (
    <div className="mood-grid">
      {list.map((m) => {
        const count = ctx.tracks.filter((t) => t.moods.includes(m.id)).length;
        return (
          <button key={m.id} type="button" className="mood-tile" style={{ '--c': m.color }} onClick={() => ctx.go({ name: 'library', mood: m.id })}>
            <span className="mood-tile-ico">
              <Glyph name={m.icon} size={24} />
            </span>
            <span className="mood-tile-label">{m.label}</span>
            <small>
              {count} titre{count > 1 ? 's' : ''}
            </small>
          </button>
        );
      })}
    </div>
  );
}

export function MoodsPage({ ctx }) {
  return (
    <div className="page">
      <PageHeader
        title="Humeurs"
        subtitle="Classe tes titres par ambiance. Crée les tiens, avec leur couleur et leur icône."
        actions={
          <button type="button" className="btn btn--lime btn--sm" onClick={() => ctx.openSheet({ type: 'mood' })}>
            <Glyph name="plus" size={18} /> Nouvelle
          </button>
        }
      />
      <div className="mood-grid mood-grid--wide">
        {ctx.moods.map((m) => {
          const count = ctx.tracks.filter((t) => t.moods.includes(m.id)).length;
          return (
            <div key={m.id} className="mood-tile-wrap" style={{ '--c': m.color }}>
              <button type="button" className="mood-tile" onClick={() => ctx.go({ name: 'library', mood: m.id })}>
                <span className="mood-tile-ico">
                  <Glyph name={m.icon} size={24} />
                </span>
                <span className="mood-tile-label">{m.label}</span>
                <small>
                  {count} titre{count > 1 ? 's' : ''}
                </small>
              </button>
              <button type="button" className="mood-edit" onClick={() => ctx.openSheet({ type: 'mood', id: m.id })} aria-label={`Modifier ${m.label}`}>
                <Glyph name="pencil" size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MorePage({ ctx }) {
  const items = [
    { name: 'playlists', label: 'Playlists', icon: 'list', text: `${ctx.playlists.length} liste${ctx.playlists.length > 1 ? 's' : ''}` },
    { name: 'favorites', label: 'Favoris', icon: 'heart', text: `${ctx.tracks.filter((t) => t.fav).length} titre(s)` },
    { name: 'history', label: 'Historique', icon: 'clock', text: 'Ce que tu as écouté' },
    { name: 'videos', label: 'Vidéos', icon: 'film', text: `${ctx.tracks.filter((t) => t.type === 'video').length} vidéo(s)` },
    { name: 'moods', label: 'Humeurs', icon: 'smile', text: `${ctx.moods.length} humeurs` },
    { name: 'images', label: 'Banque d’images', icon: 'image', text: `${ctx.images.length} image(s)` },
  ];
  return (
    <div className="page">
      <PageHeader title="Plus" subtitle="Tes collections et ta banque d’images." />
      <div className="more-grid">
        {items.map((it) => (
          <button key={it.name} type="button" className="more-card" onClick={() => ctx.go({ name: it.name })}>
            <span className="more-ico">
              <Glyph name={it.icon} size={24} />
            </span>
            <span className="more-text">
              <strong>{it.label}</strong>
              <small>{it.text}</small>
            </span>
            <Glyph name="back" size={18} className="more-arrow" />
          </button>
        ))}
      </div>
      {!ctx.tracks.length && <Empty mascot={false} small text="Astuce : glisse un titre vers la droite pour l’aimer, vers la gauche pour le jouer ensuite." />}
    </div>
  );
}

export { Empty };
