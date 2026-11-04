import { useMemo } from 'react';
import { dayKey, formatDuration, periodStart, splitArtists } from '../lib/core.js';
import { Empty, Glyph, PageHeader } from './ui.jsx';
import { groupBy } from './Extras.jsx';

const PERIODS = [
  { id: 'today', label: 'Aujourd’hui' },
  { id: 'week', label: 'Semaine' },
  { id: 'month', label: 'Mois' },
  { id: 'year', label: 'Année' },
  { id: 'all', label: 'Tout' },
];

// Série : nombre de jours consécutifs d'écoute, en finissant aujourd'hui ou hier.
function streakOf(history) {
  const days = new Set(history.map((h) => dayKey(h.at)));
  let count = 0;
  const d = new Date();
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d.getTime()))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

// Carte d'activité : 12 dernières semaines, une case par jour, intensité selon le temps écouté.
function ActivityMap({ history }) {
  const cells = useMemo(() => {
    const perDay = new Map();
    history.forEach((h) => perDay.set(dayKey(h.at), (perDay.get(dayKey(h.at)) ?? 0) + (h.sec || 0)));
    const today = new Date();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const start = new Date(end);
    start.setDate(end.getDate() - (12 * 7 - 1) - ((end.getDay() + 6) % 7));
    const out = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const sec = perDay.get(dayKey(d.getTime())) ?? 0;
      out.push({ key: dayKey(d.getTime()), sec, future: d > end });
    }
    return out;
  }, [history]);
  const max = Math.max(1, ...cells.map((c) => c.sec));
  return (
    <div className="activity" role="img" aria-label="Carte d'activité des 12 dernières semaines">
      {cells.map((c) => (
        <span
          key={c.key}
          className="activity-cell"
          title={`${c.key} · ${formatDuration(c.sec)}`}
          style={{ '--i': c.sec ? Math.max(0.15, c.sec / max) : 0 }}
        />
      ))}
    </div>
  );
}

export default function StatsPage({ ctx }) {
  const { history, byId, tracks } = ctx;
  const [period, setPeriod] = [ctx.statsPeriod, ctx.setStatsPeriod];
  const now = Date.now();

  const stats = useMemo(() => {
    const start = periodStart(period, now);
    const inP = history.filter((h) => h.at >= start && byId.has(h.id));
    const sec = inP.reduce((s, h) => s + (h.sec || 0), 0);
    const plays = inP.length;
    const skips = inP.filter((h) => h.skipped).length;

    const perTrack = new Map();
    inP.forEach((h) => {
      const r = perTrack.get(h.id) ?? { plays: 0, sec: 0 };
      r.plays += 1;
      r.sec += h.sec || 0;
      perTrack.set(h.id, r);
    });
    const topSongs = [...perTrack.entries()]
      .map(([id, r]) => ({ track: byId.get(id), ...r }))
      .sort((a, b) => b.plays - a.plays || b.sec - a.sec)
      .slice(0, 8);

    const albums = groupBy(
      inP.map((h) => byId.get(h.id)).filter(Boolean),
      (t) => [t.album?.trim()]
    )
      .map((g) => ({ name: g.name, sec: g.tracks.reduce((s, t) => s + (perTrack.get(t.id)?.sec || 0), 0) }))
      .sort((a, b) => b.sec - a.sec)
      .slice(0, 5);

    const artists = groupBy(
      inP.map((h) => byId.get(h.id)).filter(Boolean),
      (t) => splitArtists(t.artists)
    )
      .map((g) => ({ name: g.name, sec: g.tracks.reduce((s, t) => s + (perTrack.get(t.id)?.sec || 0), 0) }))
      .sort((a, b) => b.sec - a.sec)
      .slice(0, 5);

    const withDur = inP.map((h) => byId.get(h.id)).filter((t) => t && t.duration > 0);
    const avgPct = withDur.length
      ? Math.round(
          (inP.reduce((s, h) => {
            const t = byId.get(h.id);
            return t?.duration > 0 ? s + Math.min(1, (h.sec || 0) / t.duration) : s;
          }, 0) /
            withDur.length) *
            100
        )
      : 0;

    const heardIds = new Set(history.map((h) => h.id));
    const unheard = tracks.filter((t) => t.type !== 'video' && !heardIds.has(t.id)).length;
    const last = history.find((h) => byId.has(h.id));

    return { sec, plays, skips, topSongs, albums, artists, avgPct, unheard, last };
  }, [history, byId, tracks, period, now]);

  const totalAll = history.reduce((s, h) => s + (h.sec || 0), 0);

  return (
    <div className="page">
      <PageHeader title="Statistiques" subtitle="Ton temps d'écoute, tes habitudes." onBack={() => ctx.go({ name: 'more' })} />

      <div className="seg seg--wrap" role="tablist" aria-label="Période">
        {PERIODS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={period === p.id} className={`seg-btn${period === p.id ? ' is-on' : ''}`} onClick={() => setPeriod(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="stat-cards">
        <div className="stat-card stat-card--hero">
          <span className="stat-label">Temps d'écoute</span>
          <strong className="stat-big">{formatDuration(stats.sec)}</strong>
          <small>{stats.plays} lecture{stats.plays > 1 ? 's' : ''}</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">Série</span>
          <strong className="stat-big"><Glyph name="flame" size={22} /> {streakOf(history)} j</strong>
          <small>jours d'écoute consécutifs</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">Moyenne écoutée</span>
          <strong className="stat-big">{stats.avgPct} %</strong>
          <small>de chaque titre</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">Passés</span>
          <strong className="stat-big">{stats.skips}</strong>
          <small>titres passés avant la moitié</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">Jamais écoutés</span>
          <strong className="stat-big">{stats.unheard}</strong>
          <small>titres à découvrir</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">Dernier titre</span>
          <strong className="truncate">{stats.last ? byId.get(stats.last.id)?.title : '—'}</strong>
          <small>{stats.last ? new Date(stats.last.at).toLocaleString('fr-FR') : 'Rien encore'}</small>
        </div>
      </div>

      <section className="section">
        <h2 className="h-small">Carte d'activité</h2>
        <ActivityMap history={history} />
        <p className="hint">Total depuis le début : {formatDuration(totalAll)}</p>
      </section>

      {stats.topSongs.length ? (
        <section className="section">
          <h2 className="h-small">Titres les plus écoutés</h2>
          <ol className="rank-list">
            {stats.topSongs.map((r, i) => (
              <li key={r.track.id} className="rank-row">
                <span className="rank-n">{i + 1}</span>
                <span className="rank-text">
                  <strong className="truncate">{r.track.title}</strong>
                  <small className="truncate">{r.track.artists} · {r.plays} lecture{r.plays > 1 ? 's' : ''}</small>
                </span>
                <span className="rank-val">{formatDuration(r.sec)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <Empty title="Pas encore de données" text="Écoute quelques titres, les statistiques apparaîtront ici." mascot={false} small />
      )}

      <div className="stat-two">
        <section className="section">
          <h2 className="h-small">Albums</h2>
          <ol className="rank-list">
            {stats.albums.map((a) => (
              <li key={a.name} className="rank-row"><span className="rank-text"><strong className="truncate">{a.name}</strong></span><span className="rank-val">{formatDuration(a.sec)}</span></li>
            ))}
          </ol>
        </section>
        <section className="section">
          <h2 className="h-small">Artistes</h2>
          <ol className="rank-list">
            {stats.artists.map((a) => (
              <li key={a.name} className="rank-row"><span className="rank-text"><strong className="truncate">{a.name}</strong></span><span className="rank-val">{formatDuration(a.sec)}</span></li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
