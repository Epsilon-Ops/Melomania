import { useEffect } from 'react';
import Artwork from './Artwork';
import { formatTime } from '../lib/format';

// Mode voiture : très gros boutons, écran qui reste allumé, pas de détails superflus
export default function CarMode({ pb, onClose }) {
  const { current, playing, time, duration } = pb;

  // Garde l'écran allumé (Wake Lock API, si le navigateur la supporte)
  useEffect(() => {
    let lock = null;
    let cancelled = false;
    const request = async () => {
      try {
        if (navigator.wakeLock && !cancelled) lock = await navigator.wakeLock.request('screen');
      } catch {
        /* non supporté ou refusé : rien à faire */
      }
    };
    request();
    const onVisible = () => {
      if (document.visibilityState === 'visible') request();
    };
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

      {current ? (
        <>
          <div className="car-cover">
            <Artwork blob={current.cover} seed={current.title} size={300} radius={48} />
          </div>

          <div className="car-info">
            <h1 className="car-title">{current.title}</h1>
            <p className="car-artist">{current.artist}</p>
          </div>

          <div className="car-scrub">
            <input
              type="range"
              min="0"
              max={duration || 0}
              step="0.1"
              value={time}
              onChange={(e) => pb.seek(Number(e.target.value))}
              aria-label="Position"
            />
            <div className="car-times">
              <span>{formatTime(time)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="car-controls">
            <button className="car-btn" aria-label="Précédent" onClick={pb.prev}>
              ⏮
            </button>
            <button className="car-btn main" aria-label={playing ? 'Pause' : 'Lecture'} onClick={pb.toggle}>
              {playing ? '❚❚' : '▶'}
            </button>
            <button className="car-btn" aria-label="Suivant" onClick={pb.next}>
              ⏭
            </button>
          </div>
        </>
      ) : (
        <div className="car-empty">
          <div className="empty-emoji">🚗</div>
          <p>Aucune musique en cours</p>
          <button className="car-btn wide" onClick={onClose}>
            Choisir une musique
          </button>
        </div>
      )}
    </div>
  );
}
