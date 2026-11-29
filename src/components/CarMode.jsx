import { useEffect } from 'react';
import Artwork from './Artwork';
import Visualizer from './Visualizer';
import { usePlaybackProgress } from '../lib/playbackStore';
import { formatTime } from '../lib/format';
import { MODE_LABEL } from './FullPlayer';

// Mode voiture : très gros boutons, écran allumé, transition et tempo visibles, titre suivant
export default function CarMode({ track, playing, queue, index, mode, visualizer, actions, onClose }) {
  const { time, duration } = usePlaybackProgress();
  const next = queue[index + 1];
  const a = track?.analysis;

  useEffect(() => {
    let lock = null;
    let cancelled = false;
    const request = async () => {
      try {
        if (navigator.wakeLock && !cancelled) lock = await navigator.wakeLock.request('screen');
      } catch {
        /* non supporté ou refusé */
      }
    };
    request();
    const onVisible = () => document.visibilityState === 'visible' && request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release?.().catch(() => {});
    };
  }, []);

  return (
    <div className="car" role="dialog" aria-label="Mode voiture">
      <div className="car-top">
        <button className="car-exit" onClick={onClose}>
          ✕ Quitter
        </button>
        <span className="car-mode">{MODE_LABEL[mode] ?? MODE_LABEL.off}</span>
      </div>

      {track ? (
        <>
          <div className={`car-disc ${playing ? 'on' : ''}`}>
            <Artwork blob={track.cover} seed={track.title} size="min(64vw, 340px)" radius="50%" className="car-art" />
          </div>

          <div className="car-info">
            <h1>{track.title}</h1>
            <p>{track.artist}</p>
            <div className="chips-inline center">
              {a?.bpm && <span className="chip-soft">{Math.round(a.bpm)} BPM</span>}
              {a?.camelot && <span className="chip-soft">{a.camelot}</span>}
            </div>
          </div>

          {visualizer && <Visualizer playing={playing} />}

          <div className="car-scrub">
            <input
              type="range"
              className="grad-range"
              min="0"
              max={duration || 0}
              step="0.1"
              value={time}
              style={{ '--p': `${duration ? (time / duration) * 100 : 0}%` }}
              onChange={(e) => actions.seek(Number(e.target.value))}
              aria-label="Position"
            />
            <div className="times">
              <span>{formatTime(time)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="car-controls">
            <button className="car-btn" aria-label="Précédent" onClick={() => actions.prev()}>
              ⏮
            </button>
            <button className="car-btn main" aria-label={playing ? 'Pause' : 'Lecture'} onClick={() => actions.toggle()}>
              {playing ? '❚❚' : '▶'}
            </button>
            <button className="car-btn" aria-label="Suivant" onClick={() => actions.next()}>
              ⏭
            </button>
          </div>

          {next && <p className="car-next">Ensuite : {next.title}</p>}
        </>
      ) : (
        <div className="car-empty">
          <div className="empty-gem" aria-hidden="true">◆</div>
          <p>Aucune musique en cours</p>
          <button className="btn big-txt" onClick={onClose}>
            Choisir une musique
          </button>
        </div>
      )}
    </div>
  );
}
