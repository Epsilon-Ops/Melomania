import { useEffect, useRef, useState } from 'react';
import { formatTime, SKIP } from '../lib/core.js';
import { Glyph } from './ui.jsx';

const SPEEDS = [0.5, 1, 1.25, 1.5, 2];

// Vidéo enregistrée : son coupé par défaut si la musique joue, vitesse, plein écran,
// image dans l'image et moments enregistrés (repères horodatés).
export default function VideoScreen({ track, src, audioOn, setAudioOn, musicPlaying, hasMusic, onResumeMusic, onClose }) {
  const v = useRef(null);
  const screen = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [isFull, setIsFull] = useState(false);
  const [moments, setMoments] = useLocalMoments(track.id);

  const toggle = () => {
    const el = v.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const skip = (d) => {
    const el = v.current;
    if (!el) return;
    const max = Number.isFinite(el.duration) ? el.duration : Infinity;
    el.currentTime = Math.max(0, Math.min(max, el.currentTime + d));
  };

  const changeRate = (r) => {
    setRate(r);
    if (v.current) v.current.playbackRate = r;
  };

  const toggleFull = async () => {
    try {
      if (!document.fullscreenElement) await screen.current?.requestFullscreen?.();
      else await document.exitFullscreen?.();
    } catch {
      /* plein écran refusé par le navigateur */
    }
  };

  useEffect(() => {
    const onFs = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) onClose();
      const tag = e.target?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        toggle();
      } else if (e.key === 'ArrowRight') skip(SKIP);
      else if (e.key === 'ArrowLeft') skip(-SKIP);
      else if (e.key === 'm') setAudioOn(!audioOn);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const addMoment = () => setMoments([...moments, { t: Math.round(time * 10) / 10, label: `Moment ${moments.length + 1}` }].sort((a, b) => a.t - b.t));
  const removeMoment = (i) => setMoments(moments.filter((_, k) => k !== i));
  const renameMoment = (i, label) => setMoments(moments.map((m, k) => (k === i ? { ...m, label } : m)));

  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;

  return (
    <div ref={screen} className="video-screen" role="dialog" aria-modal="true" aria-label={`Vidéo : ${track.title}`} data-modal="open">
      <div className="video-top">
        <button type="button" className="ico-btn" onClick={onClose} aria-label="Fermer la vidéo">
          <Glyph name="close" />
        </button>
        <div className="video-title">
          <strong>{track.title}</strong>
          <small>{track.artists}</small>
        </div>
        <button type="button" className="ico-btn" onClick={toggleFull} aria-label={isFull ? 'Quitter le plein écran' : 'Plein écran'}>
          <Glyph name="fullscreen" />
        </button>
        {document.pictureInPictureEnabled && (
          <button type="button" className="ico-btn" onClick={() => v.current?.requestPictureInPicture?.().catch(() => {})} aria-label="Image dans l’image">
            <Glyph name="pip" />
          </button>
        )}
      </div>

      <div className="video-stage">
        <video
          ref={v}
          src={src}
          className="video-el"
          playsInline
          autoPlay
          muted={!audioOn}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onDurationChange={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
          onClick={toggle}
        />
      </div>

      <div className="video-controls">
        <div className="scrub">
          <span className="time">{formatTime(time)}</span>
          <input
            type="range"
            min="0"
            max={duration > 0 ? duration : 0}
            step="0.1"
            value={Math.min(time, duration || 0)}
            style={{ '--p': `${pct}%` }}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (v.current) v.current.currentTime = val;
              setTime(val);
            }}
            aria-label="Position dans la vidéo"
          />
          <span className="time">{formatTime(duration)}</span>
        </div>

        <div className="video-row">
          <button type="button" className="ctl ctl--big" onClick={() => skip(-SKIP)} aria-label={`Reculer de ${SKIP} secondes`}>
            <Glyph name="back15" size={32} />
          </button>
          <button type="button" className="ctl ctl--play ctl--xl" onClick={toggle} aria-label={playing ? 'Pause' : 'Lecture'}>
            <Glyph name={playing ? 'pause' : 'play'} size={34} />
          </button>
          <button type="button" className="ctl ctl--big" onClick={() => skip(SKIP)} aria-label={`Avancer de ${SKIP} secondes`}>
            <Glyph name="fwd15" size={32} />
          </button>
        </div>

        <div className="video-row video-audio">
          <button type="button" className={`pill${audioOn ? ' is-on' : ''}`} onClick={() => setAudioOn(!audioOn)} aria-pressed={audioOn}>
            <Glyph name={audioOn ? 'volume' : 'volumeOff'} size={18} />
            Son de la vidéo : {audioOn ? 'activé' : 'coupé'}
          </button>
          {hasMusic && (
            <button type="button" className={`pill${musicPlaying ? ' is-on' : ''}`} onClick={onResumeMusic}>
              <Glyph name="music" size={18} />
              {musicPlaying ? 'Musique en cours' : 'Reprendre la musique'}
            </button>
          )}
          <div className="speed-group" role="group" aria-label="Vitesse de la vidéo">
            {SPEEDS.map((r) => (
              <button key={r} type="button" className={`chip${rate === r ? ' is-on' : ''}`} aria-pressed={rate === r} onClick={() => changeRate(r)}>
                {r}×
              </button>
            ))}
          </div>
        </div>

        <div className="moments">
          <div className="moments-head">
            <span className="field-label">Moments</span>
            <button type="button" className="pill" onClick={addMoment}>
              <Glyph name="moment" size={15} /> Marquer {formatTime(time)}
            </button>
          </div>
          {moments.length === 0 ? (
            <p className="hint">Marque un passage pour y revenir plus tard.</p>
          ) : (
            <ul className="moment-list">
              {moments.map((m, i) => (
                <li key={`${m.t}-${i}`} className="moment-row">
                  <button type="button" className="moment-go" onClick={() => v.current && (v.current.currentTime = m.t)}>
                    {formatTime(m.t)}
                  </button>
                  <input className="moment-label" value={m.label} maxLength={40} onChange={(e) => renameMoment(i, e.target.value)} aria-label={`Nom du moment ${formatTime(m.t)}`} />
                  <button type="button" className="ico-btn sm" onClick={() => removeMoment(i)} aria-label="Supprimer ce moment">
                    <Glyph name="close" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="hint">
          {audioOn ? 'Le son vient de la vidéo. Ta musique est en pause.' : 'Son de la vidéo coupé : tu écoutes ta musique par-dessus.'}
        </p>
      </div>
    </div>
  );
}

// Moments mémorisés par vidéo (localStorage, léger).
function useLocalMoments(id) {
  const key = `melomania:moments:${id}`;
  const [list, setList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? [];
    } catch {
      return [];
    }
  });
  const save = (next) => {
    setList(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  return [list, save];
}
