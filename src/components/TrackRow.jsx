import { memo } from 'react';
import Artwork from './Artwork';
import Equalizer from './Equalizer';
import { formatTime } from '../lib/format';

// Une ligne de titre. Mémoïsée : elle ne se redessine que si ses propres props changent.
const TrackRow = memo(function TrackRow({
  track,
  index,
  isCur,
  curPlaying,
  isSel,
  selecting,
  reorderable,
  dropHere,
  onRowClick,
  onMore,
  onHandleDown,
  onHandleMove,
  onHandleUp,
}) {
  const cls = ['trk', isCur && 'is-cur', isSel && 'is-sel', dropHere && 'drop-here', index < 12 && 'enter']
    .filter(Boolean)
    .join(' ');

  return (
    <li className={cls} style={index < 12 ? { '--i': index } : undefined} onClick={() => onRowClick(track, index)}>
      {selecting && <span className={`pick ${isSel ? 'on' : ''}`}>{isSel ? '✓' : ''}</span>}

      <Artwork blob={track.cover} seed={track.title} size={56} radius={16} />

      <div className="trk-text">
        <div className="trk-title">
          {track.title}
          {track.kind === 'video' && <span className="vid-badge" title="Vidéo">🎬</span>}
        </div>
        <div className="trk-sub">
          {track.artist || track.fileName}
          {track.album ? ` · ${track.album}` : ''}
        </div>
      </div>

      {track.favorite && <span className="star" aria-label="Favori">★</span>}
      {isCur ? <Equalizer playing={curPlaying} /> : <span className="trk-dur">{formatTime(track.duration)}</span>}

      {reorderable && !selecting && (
        <button
          className="handle"
          aria-label="Glisser pour changer l’ordre"
          onPointerDown={(e) => onHandleDown(e, index)}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          onClick={(e) => e.stopPropagation()}
        >
          ⇅
        </button>
      )}

      {!selecting && (
        <button
          className="more"
          aria-label="Plus d’options"
          onClick={(e) => {
            e.stopPropagation();
            onMore(track);
          }}
        >
          ⋯
        </button>
      )}
    </li>
  );
});

export default TrackRow;
