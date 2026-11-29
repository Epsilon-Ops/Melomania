// Onglet Listes : playlists et tags
export default function ListsView({ playlists, tags, onOpenPlaylist, onNewPlaylist, onOpenTag }) {
  return (
    <div className="lists">
      <section>
        <div className="sec-head">
          <h3>Playlists</h3>
          <button className="btn small" onClick={onNewPlaylist}>+ Nouvelle</button>
        </div>
        {playlists.length === 0 && <p className="muted">Aucune playlist pour l’instant.</p>}
        <div className="plgrid">
          {playlists.map((p) => (
            <button key={p.id} className="plcard" onClick={() => onOpenPlaylist(p.id)}>
              <span className="plcard-ico" aria-hidden="true">≡</span>
              <span className="plcard-name">{p.name}</span>
              <span className="plcard-count">{p.trackIds.length} titre(s)</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="sec-head">
          <h3>Tags</h3>
        </div>
        {tags.length === 0 && <p className="muted">Ajoutez des tags à vos titres ou artistes.</p>}
        <div className="tag-cloud">
          {tags.map((t) => (
            <button key={t} className="tag big" onClick={() => onOpenTag(t)}>
              #{t}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
