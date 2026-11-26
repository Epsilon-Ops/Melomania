import Icon from './Icon';
import { getFolderColor } from '../config/folders';

export default function Sidebar({ open, view, go, folders, playlists, tags, counts, onNewFolder, onNewPlaylist, onImport }) {
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand">
        <span className="logo">♪</span>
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
        {folders.map((f) => (
          <NavItem
            key={f.id}
            id={`folder:${f.id}`}
            label={f.name}
            icon={<Icon name={f.icon} size={16} color="#fff" />}
            tint={getFolderColor(f.color)}
            view={view}
            go={go}
          />
        ))}
        {!folders.length && <p className="muted small pad">Aucun dossier</p>}
      </section>

      <section>
        <h4>
          Playlists
          <button className="link small" onClick={onNewPlaylist}>+ Nouvelle</button>
        </h4>
        {playlists.map((p) => (
          <NavItem
            key={p.id}
            id={`pl:${p.id}`}
            label={p.name}
            icon="≡"
            count={p.trackIds.length}
            view={view}
            go={go}
          />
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
        <button className="btn-fun wide" onClick={onImport}>+ Importer</button>
      </div>
    </aside>
  );
}

function NavItem({ id, label, icon, tint, count, view, go }) {
  return (
    <button className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => go(id)}>
      <span className="nav-icon" style={tint ? { background: tint } : undefined}>
        {icon}
      </span>
      <span className="grow ellipsis">{label}</span>
      {count !== undefined && <span className="muted small">{count}</span>}
    </button>
  );
}
