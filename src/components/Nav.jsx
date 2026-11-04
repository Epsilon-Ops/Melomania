import { Glyph } from './ui.jsx';

const BOTTOM = [
  { name: 'home', label: 'Accueil', icon: 'home' },
  { name: 'library', label: 'Musique', icon: 'music' },
  { name: 'search', label: 'Chercher', icon: 'search' },
  { name: 'folders', label: 'Dossiers', icon: 'folder' },
  { name: 'more', label: 'Plus', icon: 'more' },
];

const SIDE = [
  { name: 'home', label: 'Accueil', icon: 'home' },
  { name: 'search', label: 'Recherche', icon: 'search' },
  { name: 'library', label: 'Musique', icon: 'music' },
  { name: 'favorites', label: 'Favoris', icon: 'heart' },
  { name: 'folders', label: 'Dossiers', icon: 'folder' },
  { name: 'playlists', label: 'Playlists', icon: 'list' },
  { name: 'history', label: 'Historique', icon: 'clock' },
  { name: 'videos', label: 'Vidéos', icon: 'film' },
  { name: 'moods', label: 'Humeurs', icon: 'smile' },
  { name: 'images', label: 'Banque d’images', icon: 'image' },
];

export default function Nav({ route, go, onAdd }) {
  const isOn = (name) => {
    if (route.name === name) return true;
    if (name === 'folders' && route.name === 'folder') return true;
    if (name === 'playlists' && route.name === 'playlist') return true;
    if (name === 'library' && route.name === 'library' && !route.mood) return true;
    if (name === 'more' && ['videos', 'moods', 'history', 'images', 'favorites', 'playlists', 'playlist'].includes(route.name)) return true;
    return false;
  };

  return (
    <>
      <aside className="sidenav" aria-label="Navigation">
        <button type="button" className="sidenav-brand" onClick={() => go({ name: 'home' })}>
          <span className="sidenav-logo">
            <Glyph name="music" size={20} />
          </span>
          <strong>Melomania</strong>
        </button>
        <nav className="sidenav-items">
          {SIDE.map((it) => (
            <button
              key={it.name}
              type="button"
              className={`sidenav-item${isOn(it.name) ? ' is-on' : ''}`}
              aria-current={isOn(it.name) ? 'page' : undefined}
              onClick={() => go({ name: it.name })}
            >
              <Glyph name={it.icon} size={20} />
              <span>{it.label}</span>
            </button>
          ))}
        </nav>
        <button type="button" className="btn btn--lime sidenav-add" onClick={onAdd}>
          <Glyph name="plus" size={18} /> Ajouter
        </button>
      </aside>

      <nav className="bottomnav" aria-label="Navigation principale">
        {BOTTOM.map((it) => (
          <button
            key={it.name}
            type="button"
            className={`bn-item${isOn(it.name) ? ' is-on' : ''}`}
            aria-current={isOn(it.name) ? 'page' : undefined}
            onClick={() => go({ name: it.name })}
          >
            <Glyph name={it.icon} size={22} />
            <span>{it.label}</span>
          </button>
        ))}
        <button type="button" className="bn-add" onClick={onAdd} aria-label="Ajouter de la musique">
          <Glyph name="plus" size={24} />
        </button>
      </nav>
    </>
  );
}
