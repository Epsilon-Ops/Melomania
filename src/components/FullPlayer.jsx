import Sheet from './Sheet';
import Artwork from './Artwork';
import Visualizer from './Visualizer';
import { usePlaybackProgress } from '../lib/playbackStore';
import { formatTime } from '../lib/format';

export const MODE_LABEL = { off: 'Sans transition', fade: 'Fondu', crossonority: 'Crossonority', dj: 'Mode DJ' };

export default function FullPlayer({ track, playing, queue, index, shuffle, repeat, volume, mode, visualizer, actions, onClose, onStorage }) {
  const { time, duration } = usePlaybackProgress();
  if (!track) return null;
  const a = track.analysis;
  const pct = duration ? Math.min(100, (time / duration) * 100) : 0;

  return (
    <Sheet full title="Lecture" onClose={onClose}>
      <div className="fp">
        <div className={`fp-disc ${playing ? 'on' : ''}`}>
          <Artwork blob={track.cover} seed={track.title} size="min(70vw, 320px)" radius="50%" className="fp-art" />
        </div>

        <div className="fp-meta">
          <h2>{track.title}</h2>
          <p>
            {track.artist}
            {track.album ? ` · ${track.album}` : ''}
          </p>
          <div className="chips-inline">
            <span className="chip-soft">{MODE_LABEL[mode] ?? MODE_LABEL.off}</span>
            {a?.bpm && <span className="chip-soft">{Math.round(a.bpm)} BPM</span>}
            {a?.camelot && <span className="chip-soft">{a.camelot}</span>}
          </div>
        </div>

        {visualizer && <Visualizer playing={playing} />}

        <div className="fp-scrub">
          <input
            type="range"
            className="grad-range"
            min="0"
            max={duration || 0}
            step="0.1"
            value={time}
            style={{ '--p': `${pct}%` }}
            onChange={(e) => actions.seek(Number(e.target.value))}
            aria-label="Position"
          />
          <div className="times">
            <span>{formatTime(time)}</span>
            <span>-{formatTime(Math.max(0, duration - time))}</span>
          </div>
        </div>

        <div className="fp-controls">
          <button className={`ib ${shuffle ? 'on' : ''}`} aria-label="Lecture aléatoire" onClick={() => actions.setShuffle((s) => !s)}>
            ⇄
          </button>
          <button className="ib xl" aria-label="Précédent" onClick={() => actions.prev()}>
            ⏮
          </button>
          <button className="play-big" aria-label={playing ? 'Pause' : 'Lecture'} onClick={() => actions.toggle()}>
            {playing ? '❚❚' : '▶'}
          </button>
          <button className="ib xl" aria-label="Suivant" onClick={() => actions.next()}>
            ⏭
          </button>
          <button className={`ib ${repeat !== 'off' ? 'on' : ''}`} aria-label="Répétition" onClick={() => actions.cycleRepeat()}>
            {repeat === 'one' ? '↻¹' : '↻'}
          </button>
        </div>

        <div className="fp-tools">
          <div className="vol">
            <span aria-hidden="true">{volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}</span>
            <input
              type="range"
              className="grad-range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              style={{ '--p': `${volume * 100}%` }}
              onChange={(e) => actions.setVolume(Number(e.target.value))}
              aria-label="Volume de l’application"
            />
            <span className="muted">{Math.round(volume * 100)}%</span>
          </div>
          <button className="pill" onClick={onStorage}>
            📁 Rangement
          </button>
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
      </div>
    </Sheet>
  );
}
