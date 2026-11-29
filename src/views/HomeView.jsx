import Artwork from '../components/Artwork';
import { FolderCard } from './FoldersView';
import { loadSession, getResume } from '../lib/resume';
import { formatTime, formatTotal } from '../lib/format';
import { MODE_LABEL } from '../components/FullPlayer';

// Accueil : héros « en lecture », cartes bento, dossiers et listes en accès direct
export default function HomeView({ tracks, pb, folders, playlists, mode, go, onOpenPlayer, onPlayFolder }) {
  const session = loadSession();
  const lastId = session?.ids?.[session.index];
  const last = tracks.find((t) => t.id === lastId) ?? null;
  const lastPos = last ? getResume(last.id) : 0;
  const favs = tracks.filter((t) => t.favorite);
  const total = tracks.reduce((s, t) => s + (t.duration || 0), 0);
  const analyzed = tracks.filter((t) => t.analysis).length;
  const cur = pb.current;
  const a = cur?.analysis;
  const mix = () => pb.playAt([...tracks].sort(() => Math.random() - 0.5), 0);
  const roots = folders.filter((f) => !f.parentId).slice(0, 8);

  return (
    <div className="home">
      <section className="hero">
        {cur ? (
          <>
            <div className={`hero-disc ${pb.playing ? 'on' : ''}`}>
              <Artwork blob={cur.cover} seed={cur.title} size={120} radius="50%" />
            </div>
            <div className="hero-info">
              <span className="kicker">En lecture · {MODE_LABEL[mode] ?? MODE_LABEL.off}</span>
              <h2>{cur.title}</h2>
              <p>{cur.artist}</p>
              <div className="chips-inline">
                {a?.bpm && <span className="chip-soft">{Math.round(a.bpm)} BPM</span>}
                {a?.camelot && <span className="chip-soft">{a.camelot}</span>}
              </div>
              <div className="hero-actions">
                <button className="play-big sm" aria-label={pb.playing ? 'Pause' : 'Lecture'} onClick={pb.toggle}>
                  {pb.playing ? '❚❚' : '▶'}
                </button>
                <button className="pill" onClick={onOpenPlayer}>
                  Plein écran
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="hero-empty">
            <span className="kicker">Bonjour</span>
            <h2>Que voulez-vous écouter ?</h2>
            <p>{tracks.length ? `${tracks.length} titres dans votre bibliothèque.` : 'Importez vos premiers fichiers pour commencer.'}</p>
            <div className="hero-actions">
              <button className="btn" onClick={mix} disabled={!tracks.length}>
                Mix aléatoire
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="bento stagger">
        <section className="card b-resume" style={{ '--i': 0 }}>
          <span className="kicker">Reprendre</span>
          {last ? (
            <>
              <strong className="b-title">{last.title}</strong>
              <span className="b-sub">{lastPos > 0 ? `Arrêté à ${formatTime(lastPos)}` : 'Pas encore commencé'}</span>
              <div className="bar">
                <i style={{ transform: `scaleX(${last.duration ? Math.min(1, lastPos / last.duration) : 0})` }} />
              </div>
              <button className="btn small" onClick={() => pb.playAt([last], 0)}>
                Reprendre
              </button>
            </>
          ) : (
            <span className="b-sub">Rien à reprendre.</span>
          )}
        </section>

        <section className="card b-mix" style={{ '--i': 1 }}>
          <span className="kicker">Mix</span>
          <strong className="b-title">Aléatoire</strong>
          <span className="b-sub">Transitions : {MODE_LABEL[mode] ?? MODE_LABEL.off}</span>
          <button className="btn small" onClick={mix} disabled={!tracks.length}>
            Lancer
          </button>
        </section>

        <section className="card b-fav" style={{ '--i': 2 }}>
          <span className="kicker">Favoris</span>
          <strong className="b-title">{favs.length} titre(s)</strong>
          <button className="btn small alt" onClick={() => favs.length && pb.playAt(favs, 0)} disabled={!favs.length}>
            Écouter
          </button>
        </section>

        <section className="card b-stats" style={{ '--i': 3 }}>
          <span className="kicker">Bibliothèque</span>
          <div className="stats">
            <div>
              <b>{tracks.length}</b>
              <span>titres</span>
            </div>
            <div>
              <b>{folders.length}</b>
              <span>dossiers</span>
            </div>
            <div>
              <b>{playlists.length}</b>
              <span>listes</span>
            </div>
            <div>
              <b>{analyzed}</b>
              <span>analysés</span>
            </div>
          </div>
          <span className="b-sub">{formatTotal(total)} de musique</span>
        </section>
      </div>

      {roots.length > 0 && (
        <>
          <div className="sec-head">
            <h3>Dossiers</h3>
            <button className="link" onClick={() => go('folders')}>
              Tout voir
            </button>
          </div>
          <div className="hscroll">
            {roots.map((f, i) => (
              <FolderCard
                key={f.id}
                folder={f}
                i={i}
                count={tracks.filter((t) => t.folderId === f.id).length}
                onOpen={() => onPlayFolder(f.id)}
              />
            ))}
          </div>
        </>
      )}

      {playlists.length > 0 && (
        <>
          <div className="sec-head">
            <h3>Listes</h3>
            <button className="link" onClick={() => go('lists')}>
              Tout voir
            </button>
          </div>
          <div className="hscroll">
            {playlists.slice(0, 8).map((p, i) => (
              <button key={p.id} className="chipcard" style={{ '--pc': `var(--c${(i % 4) + 1})` }} onClick={() => go(`pl:${p.id}`)}>
                <span className="chipcard-name">{p.name}</span>
                <span className="chipcard-count">{p.trackIds.length}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
