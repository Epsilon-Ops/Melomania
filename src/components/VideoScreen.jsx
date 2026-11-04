import { useEffect, useRef, useState } from 'react';
import { formatTime, SKIP } from '../lib/core.js';
import { Glyph } from './ui.jsx';

// Vidéo enregistrée. Son coupé par défaut si la musique joue : on voit la vidéo,
// on écoute la musique. Activer le son de la vidéo met la musique en pause.
export default function VideoScreen({
  track,
  src,
  audioOn,
  setAudioOn,
  musicPlaying,
  hasMusic,
  onResumeMusic,
  onClose,
}) {
  const v = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      const tag = e.target?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        toggle();
      } else if (e.key === 'ArrowRight') skip(SKIP);
      else if (e.key === 'ArrowLeft') skip(-SKIP);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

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

  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;

  return (
    <div className="video-screen" role="dialog" aria-modal="true" aria-label={`Vidéo : ${track.title}`} data-modal="open">
      <div className="video-top">
        <button type="button" className="ico-btn" onClick={onClose} aria-label="Fermer la vidéo">
          <Glyph name="close" />
        </button>
        <div className="video-title">
          <strong>{track.title}</strong>
          <small>{track.artists}</small>
        </div>
        {document.pictureInPictureEnabled && (
          <button
            type="button"
            className="ico-btn"
            onClick={() => v.current?.requestPictureInPicture?.().catch(() => {})}
            aria-label="Image dans l’image"
          >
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
          <button
            type="button"
            className={`pill${audioOn ? ' is-on' : ''}`}
            onClick={() => setAudioOn(!audioOn)}
            aria-pressed={audioOn}
          >
            <Glyph name={audioOn ? 'volume' : 'volumeOff'} size={18} />
            Son de la vidéo : {audioOn ? 'activé' : 'coupé'}
          </button>
          {hasMusic && (
            <button type="button" className={`pill${musicPlaying ? ' is-on' : ''}`} onClick={onResumeMusic}>
              <Glyph name="music" size={18} />
              {musicPlaying ? 'Musique en cours' : 'Reprendre la musique'}
            </button>
          )}
        </div>

        <p className="hint">
          {audioOn
            ? 'Le son vient de la vidéo. Ta musique est en pause.'
            : 'Son de la vidéo coupé : tu écoutes ta musique par-dessus.'}
        </p>
      </div>
    </div>
  );
}
