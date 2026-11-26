import { useEffect, useState } from 'react';
import Icon from './Icon';
import { getFolderColor } from '../config/folders';
import { childrenOf, pathOf } from '../lib/folderTree';

export default function Sidebar({ open, view, go, folders, playlists, tags, counts, onNewFolder, onNewPlaylist, onImport, onImportFolder }) {
  // Dossiers dépliés dans l'arbre
  const [expanded, setExpanded] = useState(() => new Set());
  const toggle = (id) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  // Déplie automatiquement les ancêtres du dossier affiché
  useEffect(() => {
    if (!view.startsWith('folder:')) return;
    const ancestors = pathOf(folders, view.slice(7)).slice(0, -1).map((f) => f.id);
    if (ancestors.length) setExpanded((s) => new Set([...s, ...ancestors]));
  }, [view, folders]);

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand">
        <span className="logo">🎵</span>
        Melomania
      </div>

      <section>
        <h4>Bibliothèque</h4>
        <NavItem id="library" label="Tous les titres" icon="♫" count={counts.all} view={view} go={go} />
        <NavItem id="favorites" label="Favoris" icon="★" count={counts.fav} view={view} go={go} />
        <NavItem id="artists" label="Artistes" icon="🎤" count={counts.artists} view={view} go={go} />
      </section>

      <section>
        <h4>
          Dossiers
          <button className="link small" onClick={onNewFolder}>+ Nouveau</button>
        </h4>
        <FolderTree folders={folders} view={view} go={go} expanded={expanded} toggle={toggle} />
        {!folders.length && <p className="muted small pad">Aucun dossier</p>}
      </section>

      <section>
        <h4>
          Playlists
          <button className="link small" onClick={onNewPlaylist}>+ Nouvelle</button>
        </h4>
        {playlists.map((p) => (
          <NavItem key={p.id} id={`pl:${p.id}`} label={p.name} icon="≡" count={p.trackIds.length} view={view} go={go} />
        ))}
        {!playlists.length && <p className="muted small pad">Aucune playlist</p>}
      </section>

      {tags.length > 0 && (
        <section>
          <h4>Tags</h4>
          <div className="tag-cloud">
            {tags.map((t) => (
              <button key={t} className={`tag ${view === `tag:${t}` ? 'on' : ''}`} onClick={() => go(`tag:${t}`)}>
                #{t}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="sidebar-foot">
        <NavItem id="options" label="Options" icon="⚙" view={view} go={go} />
        <button className="btn-3d wide" onClick={onImport}>+ Fichiers</button>
        <button className="btn-3d wide alt" onClick={onImportFolder}>📁 Dossier</button>
      </div>
    </aside>
  );
}

// Arbre récursif des dossiers, indenté par niveau
function FolderTree({ folders, parentId = null, depth = 0, view, go, expanded, toggle }) {
  return childrenOf(folders, parentId).map((f) => {
    const hasKids = childrenOf(folders, f.id).length > 0;
    const isOpen = expanded.has(f.id);
    return (
      <div key={f.id}>
        <NavItem
          id={`folder:${f.id}`}
          label={f.name}
          icon={<Icon name={f.icon} size={18} color="#fff" />}
          tint={getFolderColor(f.color)}
          view={view}
          go={go}
          depth={depth}
          chevron={hasKids ? (isOpen ? '▾' : '▸') : ' '}
          onChevron={hasKids ? () => toggle(f.id) : undefined}
        />
        {isOpen && (
          <FolderTree folders={folders} parentId={f.id} depth={depth + 1} view={view} go={go} expanded={expanded} toggle={toggle} />
        )}
      </div>
    );
  });
}

function NavItem({ id, label, icon, tint, count, view, go, depth = 0, chevron, onChevron }) {
  return (
    <div className="nav-row" style={{ paddingLeft: depth * 14 }}>
      {chevron !== undefined && (
        <button className="chev" onClick={(e) => { e.stopPropagation(); onChevron?.(); }} aria-label="Déplier">
          {chevron}
        </button>
      )}
      <button className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => go(id)}>
        <span className="nav-icon" style={tint ? { background: tint } : undefined}>
          {icon}
        </span>
        <span className="grow ellipsis">{label}</span>
        {count !== undefined && <span className="muted small">{count}</span>}
      </button>
    </div>
  );
}
