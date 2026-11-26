import Artwork from './Artwork';
import Sheet from './Sheet';
import { formatTime } from '../lib/format';

const stop = (fn) => (e) => {
  e.stopPropagation();
  fn();
};

const volumeIcon = (v) => (v === 0 ? '🔇' : v < 0.5 ? '🔉' : '🔊');

export function MiniPlayer({ pb, onOpen }) {
  const { current, playing, time, duration } = pb;
  if (!current) return null;
  const ratio = duration ? Math.min(1, time / duration) : 0;

  return (
    <div className={`mini ${playing ? 'is-playing' : ''}`} role="button" onClick={onOpen}>
      <div className="mini-track">
        <div className="mini-progress" style={{ transform: `scaleX(${ratio})` }} />
      </div>
      {/* Notes qui s'envolent quand la musique joue (transform + opacity uniquement) */}
      <span className="note n1" aria-hidden="true">♪</span>
      <span className="note n2" aria-hidden="true">♫</span>

      <Artwork blob={current.cover} seed={current.title} size={46} radius={14} />
      <div className="row-text">
        <div className="row-title">{current.title}</div>
        <div className="row-sub muted">{current.artist}</div>
      </div>
      <button className="btn-3d round" aria-label={playing ? 'Pause' : 'Lecture'} onClick={stop(pb.toggle)}>
        {playing ? '❚❚' : '▶'}
      </button>
      <button className="icon-btn" aria-label="Suivant" onClick={stop(pb.next)}>
        ⏭
      </button>
    </div>
  );
}

export function FullPlayer({ pb, onClose }) {
  const { current, queue, index, playing, time, duration, shuffle, repeat, volume } = pb;
  if (!current) return null;
  const repeatLabel = { off: '⟲', all: '⟲', one: '⟲¹' }[repeat];

  return (
    <Sheet full title="En lecture" onClose={onClose}>
      <div className={`full-cover ${playing ? 'playing' : ''}`}>
        <Artwork blob={current.cover} seed={current.title} size={280} radius="50%" />
      </div>

      <h2 className="center big-title">
        {current.title}
        {current.kind === 'video' && <span className="vid-badge" title="Vidéo">🎬</span>}
      </h2>
      <p className="center muted">
        {current.artist}
        {current.album ? ` — ${current.album}` : ''}
      </p>

      <input
        className="scrub"
        type="range"
        min="0"
        max={duration || 0}
        step="0.1"
        value={time}
        onChange={(e) => pb.seek(Number(e.target.value))}
        aria-label="Position"
      />
      <div className="times">
        <span>{formatTime(time)}</span>
        <span>-{formatTime(Math.max(0, duration - time))}</span>
      </div>

      <div className="controls">
        <button className={`icon-btn ${shuffle ? 'on' : ''}`} aria-label="Lecture aléatoire" onClick={() => pb.setShuffle((s) => !s)}>
          ⇄
        </button>
        <button className="icon-btn" aria-label="Précédent" onClick={pb.prev}>⏮</button>
        <button className="btn-3d big" aria-label={playing ? 'Pause' : 'Lecture'} onClick={pb.toggle}>
          {playing ? '❚❚' : '▶'}
        </button>
        <button className="icon-btn" aria-label="Suivant" onClick={pb.next}>⏭</button>
        <button className={`icon-btn ${repeat !== 'off' ? 'on' : ''}`} aria-label="Répétition" onClick={pb.cycleRepeat}>
          {repeatLabel}
        </button>
      </div>

      {/* Volume de l'application (le volume système reste géré par les boutons de l'appareil) */}
      <div className="vol-row">
        <span aria-hidden="true">{volumeIcon(volume)}</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => pb.setVolume(Number(e.target.value))}
          aria-label="Volume de l’application"
        />
        <span className="muted small vol-pct">{Math.round(volume * 100)}%</span>
      </div>

      <h4 className="queue-title">File d’attente</h4>
      <ul className="group">
        {queue.map((t, i) => (
          <li key={`${t.id}-${i}`} className={`row ${i === index ? 'current' : ''}`} onClick={() => pb.playAt(queue, i)}>
            <div className="row-text">
              <div className="row-title">{t.title}</div>
              <div className="row-sub muted">{t.artist}</div>
            </div>
            <span className="muted small">{formatTime(t.duration)}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
