import { useEffect, useMemo, useRef, useState } from 'react';
import { formatTime, SKIP } from '../lib/core.js';
import { Cover, Eq, Glyph, Heart, Mascot } from './ui.jsx';
import Visualizer from './Visualizer.jsx';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const SLEEP = [0, 15, 30, 60];
const REPEAT_CYCLE = ['off', 'all', 'one', 'n'];
const REPEAT_LABEL = { off: 'désactivée', all: 'toute la liste', one: 'ce titre', n: 'un nombre de fois' };

// Expression de Mélo selon l'ambiance du titre et le minuteur de veille.
function expressionFor(track, moods, sleepOn) {
  if (sleepOn) return 'sleepy';
  const ids = track?.moods ?? [];
  if (ids.includes('sommeil')) return 'sleepy';
  if (ids.includes('fete') || ids.includes('energie')) return 'excited';
  if (ids.includes('focus')) return 'focus';
  if (ids.includes('chill')) return 'chill';
  return 'playing';
}

export default function Player({ pb, track, cover, moods, expanded, setExpanded, onEdit, onLyrics, onFav, onOpenEq, onOpenQueue, rings, vizStyle }) {
  const [sleepMin, setSleepMin] = useState(0);
  const [showLyrics, setShowLyrics] = useState(false);
  const [showViz, setShowViz] = useState(true);
  const [squash, setSquash] = useState(0);
  const coverRef = useRef(null);
  const lineRefs = useRef([]);
  const beatBuf = useRef(null);

  const pct = pb.duration > 0 ? Math.min(100, (pb.time / pb.duration) * 100) : 0;
  const remaining = pb.sleepEndsAt ? Math.max(1, Math.ceil((pb.sleepEndsAt - Date.now()) / 60000)) : null;
  const tags = moods.filter((m) => track.moods.includes(m.id));
  const isVideo = track.type === 'video';
  const lines = track.lyrics?.lines ?? [];
  const synced = lines.some((l) => l.t != null);
  const expr = expressionFor(track, moods, !!pb.sleepEndsAt);

  const activeLine = useMemo(() => {
    if (!synced) return -1;
    let a = -1;
    lines.forEach((l, i) => {
      if (l.t != null && l.t <= pb.time + 0.25) a = i;
    });
    return a;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track.id, synced, pb.time]);

  useEffect(() => {
    if (activeLine < 0) return;
    lineRefs.current[activeLine]?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [activeLine]);

  // Le « battement » (basses) fait pulser la pochette : on écrit une variable CSS sans re-rendu.
  useEffect(() => {
    if (!expanded || !pb.playing || !pb.binCount) return undefined;
    let raf;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      beatBuf.current ??= new Uint8Array(pb.binCount);
      const d = pb.levels(beatBuf.current);
      if (!d || !coverRef.current) return;
      let sum = 0;
      for (let i = 0; i < 6; i++) sum += d[i];
      coverRef.current.style.setProperty('--beat', (sum / 6 / 255).toFixed(3));
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [expanded, pb]);

  const cycleSpeed = () => {
    const i = SPEEDS.indexOf(pb.rate);
    pb.setRate(SPEEDS[(i + 1) % SPEEDS.length]);
  };

  const cycleSleep = () => {
    const m = SLEEP[(SLEEP.indexOf(sleepMin) + 1) % SLEEP.length];
    setSleepMin(m);
    pb.setSleep(m);
  };

  const cycleRepeat = () => {
    const i = REPEAT_CYCLE.indexOf(pb.repeat);
    pb.setRepeat(REPEAT_CYCLE[(i + 1) % REPEAT_CYCLE.length]);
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

  const abLabel = pb.abA !== null && pb.abB !== null ? `A ${formatTime(pb.abA)} → B ${formatTime(pb.abB)}` : null;

  return (
    <section className={`player${expanded ? ' is-expanded' : ''}${pb.playing ? ' is-live' : ''}`} aria-label="Lecteur">
      <div className="mini-progress" style={{ '--p': `${pct}%` }} aria-hidden="true" />

      <div className="player-row">
        <button type="button" className="player-open" onClick={() => setExpanded(!expanded)} aria-label={expanded ? 'Réduire le lecteur' : 'Ouvrir le lecteur'}>
          <span className="player-cover" ref={coverRef}>
            <span className="rings" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="halo" aria-hidden="true" />
            <span key={track.id} className="cover-enter">
              <Cover track={track} url={cover} size={expanded ? 'xl' : 'sm'} spin={!expanded && pb.playing} />
            </span>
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

          <div className="mascot-now">
            <Mascot size={84} mood={pb.playing ? 'playing' : 'idle'} expression={expr} />
            <span className="mascot-say">
              {expr === 'sleepy' ? 'Bonne nuit…' : expr === 'excited' ? 'On danse !' : expr === 'focus' ? 'Concentration.' : expr === 'chill' ? 'Tranquille.' : 'Je t’écoute.'}
            </span>
          </div>

          {showViz && vizStyle !== 'off' && (
            <div className="viz-wrap">
              <Visualizer pb={pb} style={vizStyle} active={pb.playing} />
            </div>
          )}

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
                <p className="hint lyrics-empty">Pas encore de paroles. Ajoute-les depuis « Synchroniser ».</p>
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

          {abLabel && (
            <div className="ab-bar">
              <span>{abLabel}</span>
              <button type="button" className="link-btn" onClick={pb.clearAB}>
                Effacer
              </button>
            </div>
          )}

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
            <button type="button" className={`ctl${pb.repeat !== 'off' ? ' is-on' : ''}`} onClick={cycleRepeat} aria-label={`Répétition : ${REPEAT_LABEL[pb.repeat]}`}>
              <Glyph name={pb.repeat === 'one' ? 'repeatOne' : 'repeat'} size={20} />
              {pb.repeat === 'n' && <span className="ctl-badge">{pb.repeatN}</span>}
            </button>
          </div>

          <div className="extras">
            {pb.repeat === 'n' && (
              <label className="pill">
                Répéter
                <select className="pill-select" value={pb.repeatN} onChange={(e) => pb.setRepeatN(Number(e.target.value))} aria-label="Nombre de répétitions">
                  {[2, 3, 4, 5, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} fois
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button type="button" className="pill" onClick={() => pb.abA === null ? pb.setA() : pb.setB()} aria-label="Définir A puis B">
              <Glyph name="ab" size={16} /> {pb.abA === null ? 'A' : pb.abB === null ? 'B' : 'A-B'}
            </button>
            <button type="button" className={`pill${showLyrics ? ' is-on' : ''}`} onClick={() => setShowLyrics(!showLyrics)}>
              <Glyph name="quote" size={16} /> Paroles
            </button>
            <button type="button" className="pill" onClick={onLyrics}>
              <Glyph name="pencil" size={15} /> Synchroniser
            </button>
            <button type="button" className="pill" onClick={onOpenQueue}>
              <Glyph name="queue" size={16} /> File {pb.upNext.length ? `(${pb.upNext.length})` : ''}
            </button>
            <button type="button" className="pill" onClick={onOpenEq}>
              <Glyph name="sliders" size={16} /> Égaliseur
            </button>
            <button type="button" className="pill" onClick={cycleSpeed}>
              Vitesse {pb.rate}×
            </button>
            <button type="button" className="pill" onClick={cycleRepeat}>
              <Glyph name="repeat" size={16} /> {REPEAT_LABEL[pb.repeat]}
            </button>
            <button type="button" className={`pill${pb.sleepEndsAt ? ' is-on' : ''}`} onClick={cycleSleep}>
              <Glyph name="timer" size={16} /> {remaining ? `${remaining} min` : 'Veille'}
            </button>
            {vizStyle !== 'off' && (
              <button type="button" className={`pill${showViz ? ' is-on' : ''}`} onClick={() => setShowViz(!showViz)}>
                <Glyph name="flame" size={16} /> Visuel
              </button>
            )}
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
