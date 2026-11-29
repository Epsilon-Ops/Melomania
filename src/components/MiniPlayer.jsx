import { memo } from 'react';
import Artwork from './Artwork';
import { usePlaybackProgress } from '../lib/playbackStore';

const stop = (fn) => (e) => {
  e.stopPropagation();
  fn();
};

// Mini-lecteur flottant : seule sa barre de progression se met à jour (transform, pas width)
const MiniPlayer = memo(function MiniPlayer({ track, playing, onOpen, onToggle, onNext }) {
  const { time, duration } = usePlaybackProgress();
  if (!track) return null;
  const ratio = duration ? Math.min(1, time / duration) : 0;

  return (
    <div className={`mini ${playing ? 'is-playing' : ''}`} role="button" tabIndex={0} onClick={onOpen}>
      <div className="mini-prog">
        <i style={{ transform: `scaleX(${ratio})` }} />
      </div>
      <Artwork blob={track.cover} seed={track.title} size={50} radius={16} className="mini-art" />
      <div className="mini-info">
        <div className="mini-title">{track.title}</div>
        <div className="mini-sub">{track.artist}</div>
      </div>
      <button className="mini-play" aria-label={playing ? 'Pause' : 'Lecture'} onClick={stop(onToggle)}>
        {playing ? '❚❚' : '▶'}
      </button>
      <button className="mini-next" aria-label="Suivant" onClick={stop(onNext)}>
        ⏭
      </button>
    </div>
  );
});

export default MiniPlayer;
