import { useMemo, useState } from 'react';
import { Cover, Empty, Glyph, Mascot, PageHeader } from './ui.jsx';
import { TrackRows } from './Library.jsx';
import { FolderCard } from './Folders.jsx';
import { groupBy } from './Extras.jsx';
import { HOME_SECTIONS } from '../store/settingsStore.js';
import { splitArtists } from '../lib/core.js';

export function PlaylistCard({ p, ctx, onClick }) {
  const count = ctx.playlistTracks(p).length;
  const img = p.imageId ? ctx.imgUrl(p.imageId) : null;
  return (
    <button type="button" className="playlist-card" style={{ '--c': p.color || '#00E5FF' }} onClick={onClick}>
      <span className="playlist-art">
        {img ? <img src={img} alt="" loading="lazy" /> : <Glyph name={p.kind === 'smart' ? 'wand' : p.icon || 'list'} size={30} />}
      </span>
      <strong>{p.name}</strong>
      <small>
        {count} titre{count > 1 ? 's' : ''}
        {p.kind === 'smart' ? ' · auto' : ''}
      </small>
    </button>
  );
}

// Tiroir horizontal de pochettes (titres).
function TrackRail({ items, ctx, onOpen }) {
  return (
    <div className="rail">
      {items.map((t) => (
        <button key={t.id} type="button" className="rail-card" onClick={() => onOpen(t, items)}>
          <Cover track={t} url={ctx.coverOf(t)} size="md" />
          <strong>{t.title}</strong>
          <small>{t.artists}</small>
        </button>
      ))}
    </div>
  );
}

function Section({ title, action, children }) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function Home({ ctx }) {
  const [seed, setSeed] = useState(0);
  const { settings } = ctx;
  const visible = (t) => ctx.showHidden || !t.hidden;
  const playable = ctx.tracks.filter((t) => t.type !== 'video' && visible(t));

  const recent = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const h of ctx.history) {
      if (seen.has(h.id)) continue;
      const t = ctx.byId.get(h.id);
      if (!t || t.type === 'video' || !visible(t)) continue;
      seen.add(h.id);
      out.push(t);
      if (out.length >= 6) break;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.history, ctx.byId, ctx.showHidden]);

  const favs = useMemo(() => playable.filter((t) => t.fav), [playable]);
  const recentFavs = useMemo(() => [...favs].sort((a, b) => (b.favAt ?? 0) - (a.favAt ?? 0)).slice(0, 8), [favs]);
  const added = useMemo(() => [...playable].sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0)).slice(0, 5), [playable]);
  const discover = useMemo(() => ctx.randomTracks(8), [seed, ctx.tracks.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const albums = useMemo(() => groupBy(playable, (t) => [t.album?.trim()]).slice(0, 10), [playable]);
  const artists = useMemo(() => groupBy(playable, (t) => splitArtists(t.artists)).slice(0, 10), [playable]);
  const rootFolders = ctx.folders.filter((f) => !f.parentId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const hasTracks = ctx.tracks.length > 0;
  const playIds = playable.map((t) => t.id);

  const hiddenSet = new Set(settings.homeHidden);
  const sections = settings.homeOrder.filter((id) => !hiddenSet.has(id));

  const render = (id) => {
    switch (id) {
      case 'discover':
        return hasTracks && discover.length ? (
          <Section
            key={id}
            title="Découverte"
            action={
              <button type="button" className="link-btn" onClick={() => setSeed((n) => n + 1)}>
                <Glyph name="dice" size={15} /> Autres
              </button>
            }
          >
            <TrackRail items={discover} ctx={ctx} onOpen={(t) => ctx.activate(t.id, discover.map((x) => x.id))} />
          </Section>
        ) : null;
      case 'recent':
        return recent.length ? (
          <Section key={id} title="Reprendre" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'history' })}>Historique</button>}>
            <TrackRail items={recent} ctx={ctx} onOpen={(t) => ctx.activate(t.id, recent.map((x) => x.id))} />
          </Section>
        ) : null;
      case 'recentFav':
        return recentFavs.length ? (
          <Section key={id} title="Favoris récents" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'favorites' })}>Tout voir</button>}>
            <TrackRail items={recentFavs} ctx={ctx} onOpen={(t) => ctx.activate(t.id, recentFavs.map((x) => x.id))} />
          </Section>
        ) : null;
      case 'favorites':
        return favs.length ? (
          <Section key={id} title="Favoris" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'favorites' })}>Tous</button>}>
            <TrackRail items={favs.slice(0, 12)} ctx={ctx} onOpen={(t) => ctx.activate(t.id, favs.map((x) => x.id))} />
          </Section>
        ) : null;
      case 'playlists':
        return ctx.playlists.length ? (
          <Section key={id} title="Playlists" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'playlists' })}>Toutes</button>}>
            <div className="rail">
              {ctx.playlists.map((p) => (
                <PlaylistCard key={p.id} p={p} ctx={ctx} onClick={() => ctx.go({ name: 'playlist', id: p.id })} />
              ))}
            </div>
          </Section>
        ) : null;
      case 'folders':
        return rootFolders.length ? (
          <Section key={id} title="Dossiers" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'folders' })}>Tout voir</button>}>
            <div className="rail">
              {rootFolders.map((f) => (
                <FolderCard key={f.id} folder={f} count={f.trackIds.length} onClick={() => ctx.go({ name: 'folder', id: f.id })} />
              ))}
            </div>
          </Section>
        ) : null;
      case 'albums':
        return albums.length ? (
          <Section key={id} title="Albums" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'albums' })}>Tous</button>}>
            <div className="rail">
              {albums.map((g) => (
                <button key={g.name} type="button" className="album-chip" onClick={() => ctx.go({ name: 'album', id: g.name })}>
                  <span className="album-chip-art">{g.tracks[0] && ctx.coverOf(g.tracks[0]) ? <img src={ctx.coverOf(g.tracks[0])} alt="" loading="lazy" /> : <Glyph name="disc2" size={26} />}</span>
                  <strong className="truncate">{g.name}</strong>
                </button>
              ))}
            </div>
          </Section>
        ) : null;
      case 'artists':
        return artists.length ? (
          <Section key={id} title="Artistes" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'artists' })}>Tous</button>}>
            <div className="rail">
              {artists.map((g) => (
                <button key={g.name} type="button" className="artist-chip" onClick={() => ctx.go({ name: 'artist', id: g.name })}>
                  <span className="artist-chip-art"><Glyph name="user" size={24} /></span>
                  <strong className="truncate">{g.name}</strong>
                </button>
              ))}
            </div>
          </Section>
        ) : null;
      case 'moods':
        return hasTracks ? (
          <Section key={id} title="Humeurs" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'moods' })}>Gérer</button>}>
            <MoodGrid ctx={ctx} limit={6} />
          </Section>
        ) : null;
      case 'added':
        return added.length ? (
          <Section key={id} title="Ajoutés récemment" action={<button type="button" className="link-btn" onClick={() => ctx.go({ name: 'library' })}>Bibliothèque</button>}>
            <TrackRows list={added} ctx={ctx} playIds={playIds} />
          </Section>
        ) : null;
      default:
        return null;
    }
  };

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

      {!hasTracks && <Empty title="Ton studio est vide" text="Importe un fichier ou colle un lien YouTube. Mélo t’attend." />}

      {sections.map((id) => render(id))}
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
    { name: 'playlists', label: 'Playlists', icon: 'list', text: `${ctx.playlists.length} liste(s)` },
    { name: 'favorites', label: 'Favoris', icon: 'heart', text: `${ctx.tracks.filter((t) => t.fav).length} titre(s)` },
    { name: 'albums', label: 'Albums', icon: 'disc2', text: 'Pages par album' },
    { name: 'artists', label: 'Artistes', icon: 'user', text: 'Pages par artiste' },
    { name: 'history', label: 'Historique', icon: 'clock', text: 'Ce que tu as écouté' },
    { name: 'stats', label: 'Statistiques', icon: 'chart', text: 'Temps d’écoute, habitudes' },
    { name: 'videos', label: 'Vidéos', icon: 'film', text: `${ctx.tracks.filter((t) => t.type === 'video').length} vidéo(s)` },
    { name: 'moods', label: 'Humeurs', icon: 'smile', text: `${ctx.moods.length} humeurs` },
    { name: 'images', label: 'Banque d’images', icon: 'image', text: `${ctx.images.length} image(s)` },
    { name: 'duplicates', label: 'Doublons', icon: 'copy', text: 'Retrouver les doublons' },
    { name: 'trash', label: 'Corbeille', icon: 'restore', text: `${ctx.trash.length} titre(s) · 24 h` },
  ];
  return (
    <div className="page">
      <PageHeader title="Plus" subtitle="Tes collections, tes statistiques et tes outils." />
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
    </div>
  );
}
