// Barre d'actions de la sélection multiple, flottante au-dessus de la navigation
export default function BulkBar({ count, inPlaylist, onPlay, onPlaylist, onFolder, onEdit, onFav, onRemoveFromPl, onDelete }) {
  const off = count === 0;
  return (
    <div className="bulk" role="toolbar" aria-label="Actions sur la sélection">
      <span className="bulk-count">{count}</span>
      <button disabled={off} onClick={onPlay}>▶ Lire</button>
      <button disabled={off} onClick={onPlaylist}>+ Liste</button>
      <button disabled={off} onClick={onFolder}>📁</button>
      <button disabled={off} onClick={onEdit}>Modifier</button>
      <button disabled={off} onClick={onFav}>★</button>
      {inPlaylist && (
        <button disabled={off} onClick={onRemoveFromPl}>Retirer</button>
      )}
      <button className="danger" disabled={off} onClick={onDelete}>Supprimer</button>
    </div>
  );
}
