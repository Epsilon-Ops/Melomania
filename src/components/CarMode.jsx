import { useEffect } from 'react';
import Artwork from './Artwork';
import { usePlaybackProgress } from '../lib/playbackStore';
import { formatTime } from '../lib/format';

// Mode voiture : très gros boutons, écran qui reste allumé
export default function CarMode({ track, playing, actions, onClose }) {
  const { time, duration } = usePlaybackProgress();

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
      <button className="car-exit" onClick={onClose}>
        ✕ Quitter
      </button>

      {track ? (
        <>
          <div className={`car-cover ${playing ? 'is-playing' : ''}`}>
            <Artwork blob={track.cover} seed={track.title} size="min(64vw, 340px)" radius="50%" />
          </div>
          <div className="car-info">
            <h1>{track.title}</h1>
            <p>{track.artist}</p>
          </div>
          <div className="car-scrub">
            <input
              type="range"
              min="0"
              max={duration || 0}
              step="0.1"
              value={time}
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
        </>
      ) : (
        <div className="car-empty">
          <p>Aucune musique en cours</p>
          <button className="btn big-txt" onClick={onClose}>
            Choisir une musique
          </button>
        </div>
      )}
    </div>
  );
}
