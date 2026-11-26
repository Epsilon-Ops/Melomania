import Icon from './Icon';
import { getFolderColor } from '../config/folders';

// Bandeau horizontal de dossiers (racine de la bibliothèque ou sous-dossiers)
export default function FolderStrip({ title, folders, countOf, onOpen, onNew, emptyText }) {
  return (
    <section className="folder-strip">
      <div className="strip-head">
        <h3>{title}</h3>
        <button className="btn-3d small" onClick={onNew}>
          + Nouveau
        </button>
      </div>
      <div className="strip">
        {folders.map((f) => {
          const c = getFolderColor(f.color);
          return (
            <button key={f.id} className="folder-tile" style={{ '--folder': c }} onClick={() => onOpen(f.id)}>
              <Icon name={f.icon} size={38} color={c} />
              <span className="ft-name">{f.name}</span>
              <span className="ft-count">{countOf(f.id)} titre(s)</span>
            </button>
          );
        })}
        {!folders.length && <p className="muted small">{emptyText}</p>}
      </div>
    </section>
  );
}
