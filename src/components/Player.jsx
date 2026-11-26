import Artwork from './Artwork';
import Sheet from './Sheet';
import { formatTime } from '../lib/format';

const stop = (fn) => (e) => {
  e.stopPropagation();
  fn();
};

export function MiniPlayer({ pb, onOpen }) {
  const { current, playing, time, duration } = pb;
  if (!current) return null;
  const ratio = duration ? Math.min(1, time / duration) : 0;

  return (
    <div className="mini" role="button" onClick={onOpen}>
      {/* transform (et non width) : pas de recalcul de mise en page à chaque tick */}
      <div className="mini-progress" style={{ transform: `scaleX(${ratio})` }} />
      <Artwork blob={current.cover} seed={current.title} size={44} radius={14} />
      <div className="row-text">
        <div className="row-title">{current.title}</div>
        <div className="row-sub muted">{current.artist}</div>
      </div>
      <button className="icon-btn" aria-label={playing ? 'Pause' : 'Lecture'} onClick={stop(pb.toggle)}>
        {playing ? '❚❚' : '▶'}
      </button>
      <button className="icon-btn" aria-label="Suivant" onClick={stop(pb.next)}>
        ⏭
      </button>
    </div>
  );
}

export function FullPlayer({ pb, onClose }) {
  const { current, queue, index, playing, time, duration, shuffle, repeat } = pb;
  if (!current) return null;
  const repeatLabel = { off: '⟲', all: '⟲', one: '⟲¹' }[repeat];

  return (
    <Sheet full title="En lecture" onClose={onClose}>
      <div className={`full-cover ${playing ? 'playing' : ''}`}>
        <Artwork blob={current.cover} seed={current.title} size={280} radius="50%" />
      </div>

      <h2 className="center big-title">{current.title}</h2>
      <p className="center muted">{current.artist}{current.album ? ` — ${current.album}` : ''}</p>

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
        <button className="icon-btn big" aria-label={playing ? 'Pause' : 'Lecture'} onClick={pb.toggle}>
          {playing ? '❚❚' : '▶'}
        </button>
        <button className="icon-btn" aria-label="Suivant" onClick={pb.next}>⏭</button>
        <button className={`icon-btn ${repeat !== 'off' ? 'on' : ''}`} aria-label="Répétition" onClick={pb.cycleRepeat}>
          {repeatLabel}
        </button>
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
