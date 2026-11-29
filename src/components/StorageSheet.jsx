import { useState } from 'react';
import Sheet from './Sheet';
import Icon from './Icon';
import { childrenOf } from '../lib/folderTree';
import { getFolderColor } from '../config/folders';

// Page « Rangement » : arbre de dossiers, tous fermés par défaut.
// Déplier : chevron. Ouvrir : toucher le nom, on arrive sur la page dédiée du dossier.
export default function StorageSheet({ folders, countOf, onOpenFolder, onClose }) {
  const [open, setOpen] = useState(() => new Set());

  const toggle = (id) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const level = (parentId, depth) =>
    childrenOf(folders, parentId).map((f) => {
      const kids = childrenOf(folders, f.id);
      const isOpen = open.has(f.id);
      const color = getFolderColor(f.color);
      return (
        <div key={f.id}>
          <div className="st-row" style={{ paddingLeft: depth * 24 }}>
            <button
              className="st-chev"
              aria-label={isOpen ? 'Replier' : 'Déplier'}
              aria-expanded={isOpen}
              disabled={!kids.length}
              onClick={() => toggle(f.id)}
            >
              {kids.length ? (isOpen ? '▾' : '▸') : ''}
            </button>
            <button className="st-name" style={{ '--folder': color }} onClick={() => onOpenFolder(f.id)}>
              <span className="st-ico">
                <Icon name={f.icon} size={26} color={color} />
              </span>
              <span className="st-label">{f.name}</span>
              <span className="st-count">{countOf(f.id)}</span>
            </button>
          </div>
          {isOpen && level(f.id, depth + 1)}
        </div>
      );
    });

  return (
    <Sheet title="Rangement" onClose={onClose}>
      <div className="st-tree">
        {level(null, 0)}
        {!folders.length && <p className="muted">Aucun dossier pour l’instant.</p>}
      </div>
    </Sheet>
  );
}
