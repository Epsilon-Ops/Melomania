import { memo } from 'react';
import Artwork from './Artwork';
import { usePlaybackProgress } from '../lib/playbackStore';

const stop = (fn) => (e) => {
  e.stopPropagation();
  fn();
};

// Mini-lecteur : seule la barre de progression se met à jour, le reste est mémoïsé
const MiniPlayer = memo(function MiniPlayer({ track, playing, onOpen, onToggle, onNext }) {
  const { time, duration } = usePlaybackProgress();
  if (!track) return null;
  const ratio = duration ? Math.min(1, time / duration) : 0;

  return (
    <div className={`mini ${playing ? 'is-playing' : ''}`} role="button" tabIndex={0} onClick={onOpen}>
      <div className="mini-bar">
        <i style={{ transform: `scaleX(${ratio})` }} />
      </div>
      <Artwork blob={track.cover} seed={track.title} size={52} radius={16} />
      <div className="mini-text">
        <div className="mini-title">{track.title}</div>
        <div className="mini-artist">{track.artist}</div>
      </div>
      <button className="mini-btn play" aria-label={playing ? 'Pause' : 'Lecture'} onClick={stop(onToggle)}>
        {playing ? '❚❚' : '▶'}
      </button>
      <button className="mini-btn" aria-label="Suivant" onClick={stop(onNext)}>
        ⏭
      </button>
    </div>
  );
});

export default MiniPlayer;
