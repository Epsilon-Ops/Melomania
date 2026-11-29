// Listes : playlists en cartes colorées par le thème, et tags
export default function ListsView({ playlists, tags, onOpenPlaylist, onNewPlaylist, onOpenTag }) {
  return (
    <div className="page-block">
      <div className="sec-head">
        <h3>Playlists</h3>
        <button className="btn small" onClick={onNewPlaylist}>
          + Nouvelle
        </button>
      </div>
      {playlists.length === 0 && <p className="muted">Aucune playlist. Ajoutez des titres depuis le menu d’un titre.</p>}
      <div className="plgrid stagger">
        {playlists.map((p, i) => (
          <button key={p.id} className="plcard" style={{ '--i': i, '--pc': `var(--c${(i % 4) + 1})` }} onClick={() => onOpenPlaylist(p.id)}>
            <span className="plcard-ico" aria-hidden="true">
              ≡
            </span>
            <span className="plcard-name">{p.name}</span>
            <span className="plcard-count">{p.trackIds.length} titre(s)</span>
          </button>
        ))}
      </div>

      <div className="sec-head">
        <h3>Tags</h3>
      </div>
      {tags.length === 0 && <p className="muted">Ajoutez des tags à vos titres ou artistes.</p>}
      <div className="tag-cloud">
        {tags.map((t, i) => (
          <button key={t} className="tag" style={{ '--tc': `var(--c${(i % 4) + 1})` }} onClick={() => onOpenTag(t)}>
            #{t}
          </button>
        ))}
      </div>
    </div>
  );
}
