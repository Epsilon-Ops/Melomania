import Sheet from '../components/Sheet';
import Icon from '../components/Icon';
import { getFolderColor } from '../config/folders';
import { pathOf } from '../lib/folderTree';

// Carte de dossier : couleur, icône, compteurs
export function FolderCard({ folder, count, subs = 0, onOpen, i = 0 }) {
  const c = getFolderColor(folder.color);
  return (
    <button className="fcard" style={{ '--folder': c, '--i': i }} onClick={onOpen}>
      <span className="fcard-ico">
        <Icon name={folder.icon} size={28} color="#fff" />
      </span>
      <span className="fcard-name">{folder.name}</span>
      <span className="fcard-meta">
        {count} titre(s){subs ? ` · ${subs} dossier(s)` : ''}
      </span>
    </button>
  );
}

// Racine des dossiers
export function FoldersRoot({ folders, countOf, onOpen, onNew, onImportFolder }) {
  const roots = folders.filter((f) => !f.parentId);
  return (
    <div className="page-block">
      <div className="sec-head">
        <h3>Vos dossiers</h3>
        <button className="btn small" onClick={onNew}>
          + Nouveau
        </button>
      </div>
      {roots.length ? (
        <div className="fgrid">
          {roots.map((f, i) => (
            <FolderCard
              key={f.id}
              folder={f}
              i={i}
              count={countOf(f.id)}
              subs={folders.filter((x) => x.parentId === f.id).length}
              onOpen={() => onOpen(f.id)}
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <div className="empty-gem" aria-hidden="true">📁</div>
          <p>Créez un dossier pour ranger vos titres, ou importez un dossier entier.</p>
        </div>
      )}
      <button className="btn alt wide" onClick={onImportFolder}>
        📁 Importer un dossier entier
      </button>
    </div>
  );
}

// En-tête d'une page de dossier : fil d'Ariane, sous-dossiers, actions
export function FolderHead({ folder, folders, countOf, onOpen, onNewSub, onAddTracks, onEdit, onSortSettings, sortLabel }) {
  const subs = folders.filter((f) => f.parentId === folder.id);
  const path = pathOf(folders, folder.id);
  return (
    <div className="page-block">
      <nav className="crumbs" aria-label="Chemin">
        {path.map((f, i) => (
          <span key={f.id} className="crumb-wrap">
            {i > 0 && <span className="crumb-sep">›</span>}
            <button className="crumb" onClick={() => onOpen(f.id)}>
              {f.name}
            </button>
          </span>
        ))}
      </nav>

      <div className="folder-hero" style={{ '--folder': getFolderColor(folder.color) }}>
        <Icon name={folder.icon} size={46} color="#fff" />
        <div>
          <strong>{folder.name}</strong>
          <span>
            {countOf(folder.id)} titre(s) · {subs.length} sous-dossier(s)
          </span>
        </div>
      </div>

      {subs.length > 0 && (
        <div className="fgrid small-grid">
          {subs.map((f, i) => (
            <FolderCard key={f.id} folder={f} i={i} count={countOf(f.id)} onOpen={() => onOpen(f.id)} />
          ))}
        </div>
      )}

      <div className="actions-row">
        <button className="btn small" onClick={onAddTracks}>
          + Titres
        </button>
        <button className="btn small alt" onClick={onSortSettings}>
          ⚙ Rangement · {sortLabel}
        </button>
        <button className="btn small alt" onClick={onNewSub}>
          + Sous-dossier
        </button>
        <button className="btn small alt" onClick={onEdit}>
          ✎ Dossier
        </button>
      </div>
    </div>
  );
}

// Paramètres de rangement d'un dossier : ordre libre ou tri automatique
const SORT_OPTIONS = [
  { id: 'manual', label: 'Ordre libre', desc: 'Glissez les titres avec la poignée ⇅' },
  { id: 'track', label: 'N° de piste', desc: 'Dans l’ordre des pistes de l’album' },
  { id: 'title', label: 'Titre', desc: 'Ordre alphabétique' },
  { id: 'artist', label: 'Artiste', desc: 'Par artiste, puis par titre' },
  { id: 'added', label: 'Date d’ajout', desc: 'Les plus récents en premier' },
];

export function SortSheet({ value, onPick, onClose }) {
  return (
    <Sheet title="Rangement" onClose={onClose}>
      <p className="muted small pad">Comment les titres de ce dossier sont-ils classés ?</p>
      <div className="group">
        {SORT_OPTIONS.map((o) => (
          <button key={o.id} className={`row menu-item radio ${value === o.id ? 'on' : ''}`} onClick={() => onPick(o.id)}>
            <span className="radio-dot" aria-hidden="true" />
            <span className="row-text">
              <span className="row-title">{o.label}</span>
              <span className="row-sub">{o.desc}</span>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

export const FOLDER_SORT_LABEL = Object.fromEntries(SORT_OPTIONS.map((o) => [o.id, o.label]));
