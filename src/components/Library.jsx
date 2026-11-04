import { useMemo, useState } from 'react';
import { SORTS, sortTracks, uniqSorted, formatTotal } from '../lib/core.js';
import { Cover, Empty, Eq, Glyph, Heart, PageHeader, SortableList, SwipeRow } from './ui.jsx';

// Une ligne de titre : pochette, texte, humeurs, favori, glisser pour agir.
export function TrackRow({ track, ctx, index = 0, onPlay, trailing, showDuration = false }) {
  const active = ctx.currentId === track.id;
  const tags = ctx.moods.filter((m) => track.moods.includes(m.id)).slice(0, 3);
  const kind = track.type === 'video' ? 'Vidéo' : track.type === 'youtube' ? 'YouTube' : null;
  return (
    <li className="track-li" style={{ '--i': Math.min(index, 12) }}>
      <SwipeRow onRight={() => ctx.toggleFav(track.id)} onLeft={() => ctx.addNext(track.id)}>
        <div className={`track${active ? ' is-active' : ''}`}>
          <button
            type="button"
            className="track-main"
            onClick={onPlay}
            aria-label={`${track.type === 'video' ? 'Ouvrir' : 'Lire'} ${track.title}`}
            aria-current={active ? 'true' : undefined}
          >
            <Cover track={track} url={ctx.coverOf(track)} size="sm" spin={active && ctx.playing} />
            <span className="track-text">
              <span className="track-title">{track.title}</span>
              <span className="track-artists">
                {kind && <span className="badge">{kind}</span>}
                <span className="truncate">{track.artists}</span>
                {track.album && <span className="track-album truncate">· {track.album}</span>}
              </span>
            </span>
            <span className="track-end">
              {showDuration && track.duration > 0 && <span className="dur">{formatTotal(track.duration).replace(' min', ' m')}</span>}
              {tags.map((m) => (
                <span key={m.id} className="mood-dot" style={{ '--c': m.color }} title={m.label}>
                  <Glyph name={m.icon} size={13} />
                </span>
              ))}
              {active && <Eq on={ctx.playing} />}
            </span>
          </button>
          <Heart on={track.fav} onToggle={() => ctx.toggleFav(track.id)} size={18} label={track.title} />
          {trailing}
        </div>
      </SwipeRow>
    </li>
  );
}

export function TrackRows({ list, ctx, playIds, showDuration, extraTrailing }) {
  return (
    <ol className="track-list">
      {list.map((t, i) => (
        <TrackRow
          key={t.id}
          track={t}
          ctx={ctx}
          index={i}
          showDuration={showDuration}
          onPlay={() => ctx.activate(t.id, playIds ?? list.map((x) => x.id))}
          trailing={
            extraTrailing ? (
              extraTrailing(t)
            ) : (
              <button type="button" className="ico-btn sm" onClick={() => ctx.openSheet({ type: 'track', id: t.id })} aria-label={`Modifier ${t.title}`}>
                <Glyph name="pencil" size={16} />
              </button>
            )
          }
        />
      ))}
    </ol>
  );
}

function Chips({ label, values, active, onPick, color }) {
  if (!values.length) return null;
  return (
    <div className="chips chips--scroll" role="group" aria-label={label}>
      {values.map((v) => (
        <button
          key={v}
          type="button"
          className={`chip${active === v ? ' is-on' : ''}`}
          style={color ? { '--c': color } : undefined}
          aria-pressed={active === v}
          onClick={() => onPick(active === v ? null : v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

export default function Library({ ctx, mood }) {
  const [sort, setSort] = useState('recent');
  const [genre, setGenre] = useState(null);
  const [tag, setTag] = useState(null);
  const [favOnly, setFavOnly] = useState(false);

  const base = useMemo(() => ctx.tracks.filter((t) => t.type !== 'video'), [ctx.tracks]);
  const genres = useMemo(() => uniqSorted(base.map((t) => t.genre)), [base]);
  const tags = useMemo(() => uniqSorted(base.flatMap((t) => t.tags ?? [])), [base]);

  const filtered = useMemo(() => {
    let l = base;
    if (mood) l = l.filter((t) => t.moods.includes(mood));
    if (genre) l = l.filter((t) => t.genre === genre);
    if (tag) l = l.filter((t) => (t.tags ?? []).includes(tag));
    if (favOnly) l = l.filter((t) => t.fav);
    return sortTracks(l, sort, ctx.customOrder);
  }, [base, mood, genre, tag, favOnly, sort, ctx.customOrder]);

  const activeMood = ctx.moods.find((m) => m.id === mood);
  const ids = filtered.map((t) => t.id);
  const totalDur = filtered.reduce((s, t) => s + (t.duration || 0), 0);

  return (
    <div className="page">
      <PageHeader
        title={activeMood ? activeMood.label : 'Musique'}
        subtitle={`${filtered.length} titre${filtered.length > 1 ? 's' : ''}${totalDur ? ` · ${formatTotal(totalDur)}` : ''}`}
        actions={
          <button type="button" className="btn btn--lime btn--sm" onClick={() => ctx.openSheet({ type: 'add' })}>
            <Glyph name="plus" size={18} /> Ajouter
          </button>
        }
      />

      <div className="toolbar toolbar--wrap">
        <div className="seg" role="tablist" aria-label="Trier par">
          {SORTS.map((s) => (
            <button key={s.id} type="button" role="tab" aria-selected={sort === s.id} className={`seg-btn${sort === s.id ? ' is-on' : ''}`} onClick={() => setSort(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <button type="button" className={`pill${favOnly ? ' is-on' : ''}`} onClick={() => setFavOnly(!favOnly)} aria-pressed={favOnly}>
          <Glyph name={favOnly ? 'heartFill' : 'heart'} size={16} /> Favoris
        </button>
      </div>

      <div className="chips chips--scroll" role="group" aria-label="Filtrer par humeur">
        <button type="button" className={`chip${!mood ? ' is-on' : ''}`} aria-pressed={!mood} onClick={() => ctx.go({ name: 'library' }, true)}>
          Toutes humeurs
        </button>
        {ctx.moods.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`chip${mood === m.id ? ' is-on' : ''}`}
            style={{ '--c': m.color }}
            aria-pressed={mood === m.id}
            onClick={() => ctx.go({ name: 'library', mood: mood === m.id ? null : m.id }, true)}
          >
            <Glyph name={m.icon} size={16} />
            {m.label}
          </button>
        ))}
      </div>

      <Chips label="Genres" values={genres} active={genre} onPick={setGenre} color="#A78BFF" />
      <Chips label="Tags" values={tags.map((x) => `#${x}`)} active={tag ? `#${tag}` : null} onPick={(v) => setTag(v ? v.slice(1) : null)} color="#00E5FF" />

      {base.length === 0 ? (
        <Empty title="Ta première chanson t’attend" text="Importe des fichiers audio ou colle un lien YouTube. Tout reste sur ton appareil.">
          <button type="button" className="btn btn--lime" onClick={() => ctx.openSheet({ type: 'add' })}>
            <Glyph name="plus" size={18} /> Ajouter de la musique
          </button>
        </Empty>
      ) : filtered.length === 0 ? (
        <Empty small text="Aucun titre ne correspond à ces filtres." />
      ) : sort === 'custom' && !genre && !tag && !favOnly && !mood ? (
        <>
          <p className="hint reorder-hint">Glisse la poignée pour changer l’ordre d’écoute. Il sert à la lecture « Tout lire ».</p>
          <SortableList
            items={filtered}
            getKey={(t) => t.id}
            onMove={(from, to) => ctx.reorderCustom(from, to, ids)}
            render={(t, i) => (
              <TrackRow track={t} ctx={ctx} index={i} onPlay={() => ctx.activate(t.id, ids)} trailing={null} />
            )}
          />
        </>
      ) : (
        <TrackRows list={filtered} ctx={ctx} showDuration={sort === 'duration'} />
      )}
    </div>
  );
}

export function FavoritesPage({ ctx }) {
  const favs = useMemo(() => sortTracks(ctx.tracks.filter((t) => t.fav && t.type !== 'video'), 'recent'), [ctx.tracks]);
  return (
    <div className="page">
      <PageHeader title="Favoris" subtitle={`${favs.length} titre${favs.length > 1 ? 's' : ''} que tu aimes`} />
      {favs.length ? (
        <TrackRows list={favs} ctx={ctx} />
      ) : (
        <Empty title="Pas encore de favoris" text="Touche le cœur d’un titre, ou glisse-le vers la droite." />
      )}
    </div>
  );
}

function dayLabel(at) {
  const d = new Date(at);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Aujourd’hui';
  if (d.toDateString() === yest.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function HistoryPage({ ctx }) {
  const groups = useMemo(() => {
    const out = [];
    const seen = new Map();
    ctx.history.forEach((h) => {
      const t = ctx.byId.get(h.id);
      if (!t) return;
      const label = dayLabel(h.at);
      if (!seen.has(label)) {
        seen.set(label, []);
        out.push({ label, items: seen.get(label) });
      }
      seen.get(label).push({ track: t, at: h.at });
    });
    return out;
  }, [ctx.history, ctx.byId]);

  const playIds = ctx.history.map((h) => h.id).filter((id) => ctx.byId.has(id));

  return (
    <div className="page">
      <PageHeader
        title="Historique"
        subtitle="Les titres joués récemment, du plus récent au plus ancien."
        actions={
          ctx.history.length ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => window.confirm('Effacer l’historique ?') && ctx.clearHistory()}>
              Effacer
            </button>
          ) : null
        }
      />
      {groups.length ? (
        groups.map((g) => (
          <section key={g.label} className="section">
            <div className="section-head">
              <h2 className="h-small">{g.label}</h2>
            </div>
            <ol className="track-list">
              {g.items.map((it, i) => (
                <TrackRow
                  key={`${it.track.id}-${it.at}`}
                  track={it.track}
                  ctx={ctx}
                  index={i}
                  onPlay={() => ctx.activate(it.track.id, playIds)}
                  trailing={
                    <span className="time-stamp">
                      {new Date(it.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  }
                />
              ))}
            </ol>
          </section>
        ))
      ) : (
        <Empty title="Rien pour l’instant" text="Les titres que tu écoutes apparaîtront ici." />
      )}
    </div>
  );
}

export function VideosPage({ ctx }) {
  const videos = ctx.tracks.filter((t) => t.type === 'video');
  return (
    <div className="page">
      <PageHeader
        title="Vidéos"
        subtitle="Quand ta musique joue, le son de la vidéo reste coupé par défaut."
        actions={
          <button type="button" className="btn btn--lime btn--sm" onClick={() => ctx.openSheet({ type: 'add' })}>
            <Glyph name="plus" size={18} /> Ajouter
          </button>
        }
      />
      {videos.length ? (
        <div className="video-grid">
          {videos.map((v) => (
            <button key={v.id} type="button" className="video-card" onClick={() => ctx.activate(v.id)}>
              <span className="video-thumb">
                {ctx.coverOf(v) ? <img src={ctx.coverOf(v)} alt="" loading="lazy" /> : <Glyph name="film" size={36} />}
                <span className="video-play">
                  <Glyph name="play" size={20} />
                </span>
              </span>
              <strong>{v.title}</strong>
              <small>{v.artists}</small>
            </button>
          ))}
        </div>
      ) : (
        <Empty title="Aucune vidéo" text="Importe un fichier MP4 ou MOV : il s’affiche ici, en plein écran." />
      )}
    </div>
  );
}
