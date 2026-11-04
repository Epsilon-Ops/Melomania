import { Fragment, useState } from 'react';
import { pathOf } from '../lib/core.js';
import { Empty, Glyph, PageHeader, SortableList } from './ui.jsx';
import { TrackRow, TrackRows } from './Library.jsx';

export function FolderCard({ folder, count, subCount, onClick, className = '', children }) {
  return (
    <button type="button" className={`folder-card ${className}`} style={{ '--c': folder.color }} onClick={onClick}>
      <span className="folder-icon">
        <Glyph name={folder.icon} size={26} />
      </span>
      <span className="folder-name">{folder.name}</span>
      <small>
        {count} titre{count > 1 ? 's' : ''}
        {subCount ? ` · ${subCount} sous-dossier${subCount > 1 ? 's' : ''}` : ''}
      </small>
      {children}
    </button>
  );
}

export default function Folders({ ctx, folderId }) {
  const [ordering, setOrdering] = useState(false);
  const folder = folderId ? ctx.folders.find((f) => f.id === folderId) : null;

  if (folderId && !folder) {
    return (
      <div className="page">
        <Empty title="Dossier introuvable" text="Il a peut-être été supprimé." />
      </div>
    );
  }

  const subs = ctx.folders
    .filter((f) => (f.parentId ?? null) === (folderId ?? null))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const items = folder
    ? folder.trackIds.map((id) => ctx.byId.get(id)).filter(Boolean)
    : [];
  const playableIds = items.filter((t) => t.type !== 'video').map((t) => t.id);
  const path = pathOf(ctx.folders, folderId);
  const parentRoute = folder?.parentId ? { name: 'folder', id: folder.parentId } : { name: 'folders' };
  const subCountOf = (id) => ctx.folders.filter((f) => f.parentId === id).length;
  const countOf = (f) => f.trackIds.length;

  if (!folder) {
    return (
      <div className="page">
        <PageHeader
          title="Dossiers"
          subtitle="Range ta musique : par sport, par révisions, par ambiance. Tu choisis l’ordre."
          actions={
            <>
              {subs.length > 1 && (
                <button type="button" className={`btn btn--ghost btn--sm${ordering ? ' is-active' : ''}`} onClick={() => setOrdering(!ordering)}>
                  <Glyph name="sort" size={16} /> {ordering ? 'Terminer' : 'Ordonner'}
                </button>
              )}
              <button type="button" className="btn btn--sun btn--sm" onClick={() => ctx.openSheet({ type: 'folder', parentId: null })}>
                <Glyph name="plus" size={18} /> Dossier
              </button>
            </>
          }
        />
        {subs.length === 0 ? (
          <Empty title="Aucun dossier" text="Crée un dossier pour regrouper des titres. Un dossier peut en contenir d’autres.">
            <button type="button" className="btn btn--sun" onClick={() => ctx.openSheet({ type: 'folder', parentId: null })}>
              <Glyph name="plus" size={18} /> Créer un dossier
            </button>
          </Empty>
        ) : ordering ? (
          <SortableList
            className="folder-sort"
            items={subs}
            getKey={(f) => f.id}
            onMove={(from, to) => ctx.reorderFolderSiblings(null, from, to)}
            render={(f) => (
              <FolderRowMini folder={f} count={countOf(f)} subCount={subCountOf(f.id)} />
            )}
          />
        ) : (
          <div className="folder-grid">
            {subs.map((f) => (
              <FolderCard key={f.id} folder={f} count={countOf(f)} subCount={subCountOf(f.id)} onClick={() => ctx.go({ name: 'folder', id: f.id })} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="page" style={{ '--c': folder.color }}>
      <nav className="crumbs" aria-label="Chemin du dossier">
        <button type="button" className="crumb" onClick={() => ctx.go({ name: 'folders' })}>
          Dossiers
        </button>
        {path.map((p) => (
          <Fragment key={p.id}>
            <span className="crumb-sep" aria-hidden="true">
              /
            </span>
            <button
              type="button"
              className="crumb"
              aria-current={p.id === folder.id ? 'page' : undefined}
              onClick={() => ctx.go({ name: 'folder', id: p.id })}
            >
              {p.name}
            </button>
          </Fragment>
        ))}
      </nav>

      <PageHeader
        color={folder.color}
        title={folder.name}
        subtitle={`${items.length} titre${items.length > 1 ? 's' : ''} · ${subs.length} sous-dossier${subs.length > 1 ? 's' : ''}`}
        onBack={() => ctx.go(parentRoute)}
        actions={
          <>
            {playableIds.length > 0 && (
              <button type="button" className="btn btn--sun btn--sm" onClick={() => ctx.activate(playableIds[0], playableIds)}>
                <Glyph name="play" size={16} /> Tout lire
              </button>
            )}
            {playableIds.length > 1 && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => ctx.playShuffled(playableIds)}>
                <Glyph name="shuffle" size={16} /> Aléatoire
              </button>
            )}
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => ctx.openSheet({ type: 'pick', kind: 'folder', id: folder.id })}>
              <Glyph name="plus" size={16} /> Titres
            </button>
            <button type="button" className={`ico-btn${ordering ? ' is-active' : ''}`} onClick={() => setOrdering(!ordering)} aria-label="Changer l’ordre">
              <Glyph name="sort" size={18} />
            </button>
            <button type="button" className="ico-btn" onClick={() => ctx.openSheet({ type: 'folder', id: folder.id })} aria-label="Modifier le dossier">
              <Glyph name="pencil" size={18} />
            </button>
          </>
        }
      />

      {ordering && (
        <p className="hint reorder-hint">Glisse les poignées pour organiser. L’ordre des titres sert à « Tout lire ».</p>
      )}

      {subs.length > 0 && !ordering && (
        <div className="folder-grid">
          {subs.map((f) => (
            <FolderCard key={f.id} folder={f} count={countOf(f)} subCount={subCountOf(f.id)} onClick={() => ctx.go({ name: 'folder', id: f.id })} />
          ))}
          <button type="button" className="folder-card folder-add" onClick={() => ctx.openSheet({ type: 'folder', parentId: folder.id })}>
            <Glyph name="plus" size={28} />
            <span>Sous-dossier</span>
          </button>
        </div>
      )}

      {ordering && subs.length > 1 && (
        <>
          <h2 className="h-small">Sous-dossiers</h2>
          <SortableList
            className="folder-sort"
            items={subs}
            getKey={(f) => f.id}
            onMove={(from, to) => ctx.reorderFolderSiblings(folder.id, from, to)}
            render={(f) => <FolderRowMini folder={f} count={countOf(f)} subCount={subCountOf(f.id)} onOpen={() => ctx.go({ name: 'folder', id: f.id })} />}
          />
        </>
      )}

      {subs.length === 0 && !ordering && (
        <button type="button" className="btn btn--ghost btn--sm sub-add" onClick={() => ctx.openSheet({ type: 'folder', parentId: folder.id })}>
          <Glyph name="plus" size={16} /> Sous-dossier
        </button>
      )}

      {items.length === 0 ? (
        <Empty small text="Ce dossier est vide. Ajoute des titres avec « Titres »." />
      ) : ordering ? (
        <>
          <h2 className="h-small">Ordre d’écoute</h2>
          <SortableList
            items={items}
            getKey={(t) => t.id}
            onMove={(from, to) => ctx.moveFolderTrack(folder.id, from, to)}
            render={(t, i) => <TrackRow track={t} ctx={ctx} index={i} onPlay={() => ctx.activate(t.id, playableIds)} trailing={null} />}
          />
        </>
      ) : (
        <TrackRows list={items} ctx={ctx} playIds={playableIds} />
      )}
    </div>
  );
}

function FolderRowMini({ folder, count, subCount, onOpen }) {
  return (
    <button type="button" className="folder-row" style={{ '--c': folder.color }} onClick={onOpen} disabled={!onOpen}>
      <span className="folder-icon">
        <Glyph name={folder.icon} size={20} />
      </span>
      <span className="folder-row-text">
        <strong>{folder.name}</strong>
        <small>
          {count} titre{count > 1 ? 's' : ''}
          {subCount ? ` · ${subCount} sous-dossier${subCount > 1 ? 's' : ''}` : ''}
        </small>
      </span>
    </button>
  );
}
