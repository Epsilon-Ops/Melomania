import { memo } from 'react';

export const TABS = [
  { id: 'home', label: 'Accueil' },
  { id: 'music', label: 'Musique' },
  { id: 'folders', label: 'Dossiers' },
  { id: 'lists', label: 'Listes' },
  { id: 'settings', label: 'Réglages' },
];

const ICONS = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  music: <path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-0.01 0M20 16a3 3 0 1 1-0.01 0" />,
  folders: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  lists: <path d="M4 6h12M4 12h12M4 18h7M17 15v6M14 18h6" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
    </>
  ),
  import: <path d="M12 4v12M6 10l6 6 6-6M4 20h16" />,
};

const Icon = ({ id }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICONS[id]}
  </svg>
);

// Navigation : barre flottante en bas sur téléphone, fine colonne à gauche sur ordinateur
// (elle s'élargit au survol, par-dessus le contenu, sans le décaler).
const Nav = memo(function Nav({ tab, onTab, onImport }) {
  return (
    <nav className="nav" aria-label="Navigation principale">
      <div className="nav-inner">
        <div className="nav-brand" aria-hidden="true">◆</div>
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`nav-item ${tab === t.id ? 'on' : ''}`}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => onTab(t.id)}
          >
            <span className="nav-ico">
              <Icon id={t.id} />
            </span>
            <span className="nav-lbl">{t.label}</span>
          </button>
        ))}
        <button className="nav-item nav-import" onClick={onImport}>
          <span className="nav-ico">
            <Icon id="import" />
          </span>
          <span className="nav-lbl">Importer</span>
        </button>
      </div>
    </nav>
  );
});

export default Nav;
