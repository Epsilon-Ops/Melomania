import Artwork from './Artwork';
import Equalizer from './Equalizer';
import { formatTime } from '../lib/format';

export default function TrackList({ tracks, currentId, playing, selecting, selected, onRowClick, onMore }) {
  return (
    <ul className="group track-list">
      {tracks.map((t, i) => {
        const isCur = t.id === currentId;
        const isSel = selected.has(t.id);
        return (
          <li
            key={t.id}
            className={`row track ${isCur ? 'current' : ''} ${isSel ? 'selected' : ''}`}
            style={{ '--i': Math.min(i, 14) }}
            onClick={() => onRowClick(t, i)}
          >
            {selecting && <span className={`check ${isSel ? 'on' : ''}`}>{isSel ? '✓' : ''}</span>}
            <Artwork blob={t.cover} seed={t.title} size={48} radius={14} />
            <div className="row-text">
              <div className="row-title">
                {t.title}
                {t.kind === 'video' && <span className="vid-badge" title="Vidéo">🎬</span>}
              </div>
              <div className="row-sub muted">
                {t.artist || t.fileName}
                {t.album ? ` · ${t.album}` : ''}
              </div>
              {t.tags?.length > 0 && (
                <div className="tag-line">
                  {t.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="tag">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {t.favorite && <span className="star">★</span>}
            {isCur ? <Equalizer playing={playing} /> : <span className="dur muted small">{formatTime(t.duration)}</span>}
            {!selecting && (
              <button
                className="more"
                aria-label="Plus d’options"
                onClick={(e) => {
                  e.stopPropagation();
                  onMore(t);
                }}
              >
                ⋯
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
