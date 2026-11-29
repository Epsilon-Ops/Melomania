import Sheet from './Sheet';
import Artwork from './Artwork';
import { usePlaybackProgress } from '../lib/playbackStore';
import { formatTime } from '../lib/format';

export default function FullPlayer({ track, playing, queue, index, shuffle, repeat, volume, actions, onClose, onStorage }) {
  const { time, duration } = usePlaybackProgress();
  if (!track) return null;

  return (
    <Sheet full title="Lecture" onClose={onClose}>
      <div className={`np-cover ${playing ? 'is-playing' : ''}`}>
        <Artwork blob={track.cover} seed={track.title} size={280} radius="50%" className="np-art" />
      </div>

      <div className="np-info">
        <h2>
          {track.title}
          {track.kind === 'video' && <span className="vid-badge">🎬</span>}
        </h2>
        <p>
          {track.artist}
          {track.album ? ` — ${track.album}` : ''}
        </p>
      </div>

      <button className="btn alt small np-storage" onClick={onStorage}>
        📁 Rangement
      </button>

      <div className="np-scrub">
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
          <span>-{formatTime(Math.max(0, duration - time))}</span>
        </div>
      </div>

      <div className="np-controls">
        <button className={`ib ${shuffle ? 'on' : ''}`} aria-label="Lecture aléatoire" onClick={() => actions.setShuffle((s) => !s)}>
          ⇄
        </button>
        <button className="ib xl" aria-label="Précédent" onClick={() => actions.prev()}>
          ⏮
        </button>
        <button className="btn big" aria-label={playing ? 'Pause' : 'Lecture'} onClick={() => actions.toggle()}>
          {playing ? '❚❚' : '▶'}
        </button>
        <button className="ib xl" aria-label="Suivant" onClick={() => actions.next()}>
          ⏭
        </button>
        <button className={`ib ${repeat !== 'off' ? 'on' : ''}`} aria-label="Répétition" onClick={() => actions.cycleRepeat()}>
          {repeat === 'one' ? '↻¹' : '↻'}
        </button>
      </div>

      <div className="vol">
        <span aria-hidden="true">{volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => actions.setVolume(Number(e.target.value))}
          aria-label="Volume de l’application"
        />
        <span className="muted">{Math.round(volume * 100)}%</span>
      </div>

      <h4 className="sec-title">File d’attente</h4>
      <ul className="list">
        {queue.map((t, i) => (
          <li key={`${t.id}-${i}`} className={`trk ${i === index ? 'is-cur' : ''}`} onClick={() => actions.playAt(queue, i)}>
            <div className="trk-text">
              <div className="trk-title">{t.title}</div>
              <div className="trk-sub">{t.artist}</div>
            </div>
            <span className="trk-dur">{formatTime(t.duration)}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
