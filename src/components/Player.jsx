import { useEffect, useMemo, useRef, useState } from 'react';
import { formatTime, SKIP } from '../lib/core.js';
import { Cover, Eq, Glyph, Heart } from './ui.jsx';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const SLEEP = [0, 15, 30, 60];
const REPEAT_NEXT = { off: 'all', all: 'one', one: 'off' };

export default function Player({ pb, track, cover, moods, expanded, setExpanded, onEdit, onLyrics, onFav }) {
  const [sleepMin, setSleepMin] = useState(0);
  const [showLyrics, setShowLyrics] = useState(false);
  const [squash, setSquash] = useState(0);
  const lineRefs = useRef([]);

  const pct = pb.duration > 0 ? Math.min(100, (pb.time / pb.duration) * 100) : 0;
  const remaining = pb.sleepEndsAt ? Math.max(1, Math.ceil((pb.sleepEndsAt - Date.now()) / 60000)) : null;
  const tags = moods.filter((m) => track.moods.includes(m.id));
  const isVideo = track.type === 'video';
  const lines = track.lyrics?.lines ?? [];
  const synced = lines.some((l) => l.t != null);

  const activeLine = useMemo(() => {
    if (!synced) return -1;
    let a = -1;
    lines.forEach((l, i) => {
      if (l.t != null && l.t <= pb.time + 0.25) a = i;
    });
    return a;
  }, [lines, synced, pb.time]);

  useEffect(() => {
    if (activeLine < 0) return;
    lineRefs.current[activeLine]?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [activeLine]);

  const cycleSpeed = () => {
    const i = SPEEDS.indexOf(pb.rate);
    pb.setRate(SPEEDS[(i + 1) % SPEEDS.length]);
  };

  const cycleSleep = () => {
    const m = SLEEP[(SLEEP.indexOf(sleepMin) + 1) % SLEEP.length];
    setSleepMin(m);
    pb.setSleep(m);
  };

  const togglePlay = () => {
    setSquash((n) => n + 1);
    pb.toggle();
  };

  const playIcon = (
    <span key={squash} className="play-ico squash-anim">
      <Glyph name={pb.playing ? 'pause' : 'play'} size={pb.playing ? 22 : 24} />
    </span>
  );

  return (
    <section className={`player${expanded ? ' is-expanded' : ''}${pb.playing ? ' is-live' : ''}`} aria-label="Lecteur">
      <div className="mini-progress" style={{ '--p': `${pct}%` }} aria-hidden="true" />

      <div className="player-row">
        <button type="button" className="player-open" onClick={() => setExpanded(!expanded)} aria-label={expanded ? 'Réduire le lecteur' : 'Ouvrir le lecteur'}>
          <span className="player-cover">
            <span className="halo" aria-hidden="true" />
            <Cover track={track} url={cover} size={expanded ? 'xl' : 'sm'} spin={!expanded && pb.playing} />
          </span>
          <span className="player-text">
            <strong className="player-title">{track.title}</strong>
            <small className="player-artists">
              {pb.playing ? <Eq on /> : null} {track.artists}
            </small>
          </span>
        </button>

        <div className="player-quick">
          <button type="button" className="ctl" onClick={() => pb.skip(-SKIP)} aria-label={`Reculer de ${SKIP} secondes`}>
            <Glyph name="back15" size={24} />
          </button>
          <button type="button" className="ctl ctl--play" onClick={togglePlay} aria-label={pb.playing ? 'Pause' : 'Lecture'}>
            {playIcon}
          </button>
          <button type="button" className="ctl" onClick={() => pb.skip(SKIP)} aria-label={`Avancer de ${SKIP} secondes`}>
            <Glyph name="fwd15" size={24} />
          </button>
          <button type="button" className="ctl xp-only" onClick={pb.next} aria-label="Titre suivant">
            <Glyph name="next" size={20} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="player-full">
          <div className="player-full-top">
            <button type="button" className="ico-btn" onClick={() => setExpanded(false)} aria-label="Réduire">
              <Glyph name="down" />
            </button>
            <span className="player-kicker">
              <Eq on={pb.playing} /> {isVideo ? 'Vidéo' : pb.upNext.length ? `Ensuite : ${pb.upNext.length}` : 'En lecture'}
            </span>
            <button type="button" className="ico-btn" onClick={onEdit} aria-label="Modifier les infos">
              <Glyph name="pencil" size={18} />
            </button>
          </div>

          <div className="now-meta">
            <Heart on={track.fav} onToggle={onFav} size={24} label={track.title} />
            <div>
              {track.album && <small className="album-line">{track.album}</small>}
              {track.genre && <span className="genre-pill">{track.genre}</span>}
            </div>
          </div>

          {(tags.length > 0 || (track.tags ?? []).length > 0) && (
            <div className="tags">
              {tags.map((m) => (
                <span key={m.id} className="tag" style={{ '--c': m.color }}>
                  <Glyph name={m.icon} size={14} /> {m.label}
                </span>
              ))}
              {(track.tags ?? []).map((t) => (
                <span key={t} className="tag is-tag">
                  #{t}
                </span>
              ))}
            </div>
          )}

          {showLyrics && (
            <div className="lyrics" aria-live="polite">
              {lines.length === 0 ? (
                <p className="hint lyrics-empty">Pas encore de paroles. Ajoute-les depuis « Paroles ».</p>
              ) : (
                lines.map((l, i) => (
                  <p
                    key={i}
                    ref={(el) => (lineRefs.current[i] = el)}
                    className={`lyric${i === activeLine ? ' is-active' : ''}${l.t != null ? ' is-timed' : ''}`}
                    onClick={() => l.t != null && pb.seek(l.t)}
                  >
                    {l.text || '\u00a0'}
                  </p>
                ))
              )}
            </div>
          )}

          <div className="scrub">
            <span className="time">{formatTime(pb.time)}</span>
            <input
              type="range"
              min="0"
              max={pb.duration > 0 ? pb.duration : 0}
              step="0.1"
              value={Math.min(pb.time, pb.duration || 0)}
              onChange={(e) => pb.seek(Number(e.target.value))}
              style={{ '--p': `${pct}%` }}
              aria-label="Position dans le titre"
            />
            <span className="time">{formatTime(pb.duration)}</span>
          </div>

          <div className="controls">
            <button type="button" className={`ctl${pb.shuffle ? ' is-on' : ''}`} onClick={() => pb.setShuffle(!pb.shuffle)} aria-label="Lecture aléatoire" aria-pressed={pb.shuffle}>
              <Glyph name="shuffle" size={20} />
            </button>
            <button type="button" className="ctl" onClick={pb.prev} aria-label="Titre précédent">
              <Glyph name="prev" size={26} />
            </button>
            <button type="button" className="ctl ctl--big" onClick={() => pb.skip(-SKIP)} aria-label={`Reculer de ${SKIP} secondes`}>
              <Glyph name="back15" size={32} />
            </button>
            <button type="button" className="ctl ctl--play ctl--xl" onClick={togglePlay} aria-label={pb.playing ? 'Pause' : 'Lecture'}>
              {playIcon}
            </button>
            <button type="button" className="ctl ctl--big" onClick={() => pb.skip(SKIP)} aria-label={`Avancer de ${SKIP} secondes`}>
              <Glyph name="fwd15" size={32} />
            </button>
            <button type="button" className="ctl" onClick={pb.next} aria-label="Titre suivant">
              <Glyph name="next" size={26} />
            </button>
            <button
              type="button"
              className={`ctl${pb.repeat !== 'off' ? ' is-on' : ''}`}
              onClick={() => pb.setRepeat(REPEAT_NEXT[pb.repeat])}
              aria-label={`Répétition : ${pb.repeat === 'off' ? 'désactivée' : pb.repeat === 'one' ? 'un titre' : 'tout'}`}
            >
              <Glyph name={pb.repeat === 'one' ? 'repeatOne' : 'repeat'} size={20} />
            </button>
          </div>

          <div className="extras">
            <button type="button" className={`pill${showLyrics ? ' is-on' : ''}`} onClick={() => setShowLyrics(!showLyrics)}>
              <Glyph name="quote" size={16} /> Paroles
            </button>
            <button type="button" className="pill" onClick={onLyrics}>
              <Glyph name="pencil" size={15} /> Synchroniser
            </button>
            <button type="button" className="pill" onClick={cycleSpeed}>
              Vitesse {pb.rate}×
            </button>
            <button type="button" className={`pill${pb.sleepEndsAt ? ' is-on' : ''}`} onClick={cycleSleep}>
              <Glyph name="timer" size={16} /> {remaining ? `${remaining} min` : 'Veille'}
            </button>
            <label className="volume">
              <Glyph name={pb.volume > 0.01 ? 'volume' : 'volumeOff'} size={18} />
              <input type="range" min="0" max="1" step="0.01" value={pb.volume} onChange={(e) => pb.setVolume(Number(e.target.value))} aria-label="Volume" />
            </label>
          </div>
        </div>
      )}
    </section>
  );
}
