import { useState } from 'react';
import Sheet from './Sheet';
import Icon from './Icon';
import { FOLDER_COLORS, FOLDER_ICONS, DEFAULT_FOLDER_STYLE, getFolderColor } from '../config/folders';

export default function FolderForm({ folder, onSubmit, onDelete, onClose }) {
  const [name, setName] = useState(folder?.name ?? '');
  const [color, setColor] = useState(folder?.color ?? DEFAULT_FOLDER_STYLE.color);
  const [icon, setIcon] = useState(folder?.icon ?? DEFAULT_FOLDER_STYLE.icon);
  const hex = getFolderColor(color);
  const valid = name.trim().length > 0;

  return (
    <Sheet
      title={folder ? 'Dossier' : 'Nouveau dossier'}
      onClose={onClose}
      right={
        <button className="link bold" disabled={!valid} onClick={() => valid && onSubmit({ name: name.trim(), color, icon })}>
          OK
        </button>
      }
    >
      <div className="folder-preview" style={{ '--folder': hex }}>
        <Icon name={icon} size={44} color={hex} />
        <span>{name.trim() || 'Mon dossier'}</span>
      </div>

      <div className="group">
        <div className="field">
          <label>Nom</label>
          <input autoFocus value={name} placeholder="Ex. Rock des années 90" onChange={(e) => setName(e.target.value)} />
        </div>
      </div>

      <h4 className="section-label">Couleur</h4>
      <div className="color-row">
        {FOLDER_COLORS.map((c) => (
          <button
            key={c.id}
            aria-label={c.label}
            className={`color-dot ${color === c.id ? 'on' : ''}`}
            style={{ background: c.color, '--c': c.color }}
            onClick={() => setColor(c.id)}
          />
        ))}
      </div>

      <h4 className="section-label">Icône</h4>
      <div className="icon-row">
        {Object.keys(FOLDER_ICONS).map((k) => (
          <button key={k} aria-label={k} className={`icon-pick ${icon === k ? 'on' : ''}`} style={{ '--c': hex }} onClick={() => setIcon(k)}>
            <Icon name={k} size={26} color={icon === k ? hex : undefined} />
          </button>
        ))}
      </div>

      {onDelete && (
        <div className="group" style={{ marginTop: 20 }}>
          <button className="row menu-item danger" onClick={onDelete}>
            Supprimer le dossier
          </button>
        </div>
      )}
    </Sheet>
  );
}
