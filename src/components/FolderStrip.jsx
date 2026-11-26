import Icon from './Icon';
import { getFolderColor } from '../config/folders';

// Bandeau horizontal des dossiers, affiché sur la bibliothèque
export default function FolderStrip({ folders, countOf, onOpen, onNew }) {
  return (
    <section className="folder-strip">
      <div className="strip-head">
        <h3>Dossiers</h3>
        <button className="link small" onClick={onNew}>
          + Nouveau
        </button>
      </div>
      <div className="strip">
        {folders.map((f) => {
          const c = getFolderColor(f.color);
          return (
            <button key={f.id} className="folder-tile" style={{ '--folder': c }} onClick={() => onOpen(f.id)}>
              <Icon name={f.icon} size={34} color={c} />
              <span className="ft-name">{f.name}</span>
              <span className="ft-count">{countOf(f.id)} titre(s)</span>
            </button>
          );
        })}
        {!folders.length && <p className="muted small">Créez un dossier pour ranger vos titres 📁</p>}
      </div>
    </section>
  );
}
