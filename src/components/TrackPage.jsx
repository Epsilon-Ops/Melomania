import TrackList from './TrackList';
import { formatTotal } from '../lib/format';

// Page de titres : en-tête d'extra (sous-dossiers, chips…), barre d'outils, liste
export default function TrackPage({
  extra,
  notice,
  query,
  setQuery,
  searching,
  setSearching,
  sortValue,
  sortOptions,
  onSort,
  selecting,
  onToggleSelecting,
  onSelectAll,
  onClearSelection,
  tracks,
  totalSec,
  currentId,
  playing,
  selected,
  onRowClick,
  onMore,
  reorderable,
  onReorder,
  emptyText,
}) {
  return (
    <>
      {extra}

      <div className="tp-bar">
        {searching ? (
          <input
            autoFocus
            className="search"
            type="search"
            placeholder="Titre, artiste, tag…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        ) : (
          <span className="tp-count">
            {tracks.length} titre(s) <em>· {formatTotal(totalSec)}</em>
          </span>
        )}
        <button className={`ib ${searching ? 'on' : ''}`} aria-label="Rechercher" onClick={() => setSearching((s) => !s)}>
          ⌕
        </button>
        {sortOptions && (
          <select className="sel" aria-label="Trier" value={sortValue} onChange={(e) => onSort(e.target.value)}>
            {Object.entries(sortOptions).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        )}
        <button className={`ib ${selecting ? 'on' : ''}`} aria-label="Sélection multiple" onClick={onToggleSelecting}>
          ☑
        </button>
      </div>

      {selecting && (
        <div className="sel-all">
          <button className="btn small" onClick={onSelectAll}>
            Tout sélectionner
          </button>
          <button className="btn small alt" onClick={onClearSelection}>
            Tout désélectionner
          </button>
        </div>
      )}

      {notice}

      {tracks.length > 0 ? (
        <TrackList
          tracks={tracks}
          currentId={currentId}
          playing={playing}
          selecting={selecting}
          selected={selected}
          onRowClick={onRowClick}
          onMore={onMore}
          reorderable={reorderable}
          onReorder={onReorder}
        />
      ) : (
        <div className="empty">
          <div className="empty-gem" aria-hidden="true">◆</div>
          <p>{emptyText}</p>
        </div>
      )}
    </>
  );
}
