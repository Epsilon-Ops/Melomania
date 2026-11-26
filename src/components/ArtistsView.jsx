// Liste des artistes : ouvrir pour voir ses titres, ✎ pour modifier
export default function ArtistsView({ artists, countOf, onOpen, onEdit, onNew }) {
  return (
    <div className="artists-view">
      <button className="btn-fun" onClick={onNew}>
        + Nouvel artiste
      </button>

      {!artists.length && (
        <p className="empty">🎤 Aucun artiste pour l’instant. Ils sont créés automatiquement à l’import.</p>
      )}

      {artists.length > 0 && (
        <ul className="group">
          {artists.map((a) => (
            <li key={a.id} className="row">
              <button className="avatar" onClick={() => onOpen(a.id)} aria-label={a.name}>
                {a.name.slice(0, 1).toUpperCase()}
              </button>
              <button className="row-text left" onClick={() => onOpen(a.id)}>
                <div className="row-title">{a.name}</div>
                <div className="row-sub muted">
                  {countOf(a.id)} titre(s)
                  {(a.tags || []).map((t) => (
                    <span key={t} className="tag">
                      #{t}
                    </span>
                  ))}
                </div>
              </button>
              <button className="more" onClick={() => onEdit(a)} aria-label="Modifier">
                ✎
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
