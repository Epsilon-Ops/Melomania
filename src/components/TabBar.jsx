import { memo } from 'react';

const ICON = {
  music: (
    <path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-0.01 0M20 16a3 3 0 1 1-0.01 0" />
  ),
  folders: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  lists: <path d="M4 6h12M4 12h12M4 18h7M17 15v6M14 18h6" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
    </>
  ),
};

const TABS = [
  { id: 'music', label: 'Musique' },
  { id: 'folders', label: 'Dossiers' },
  { id: 'lists', label: 'Listes' },
  { id: 'settings', label: 'Réglages' },
];

// Navigation principale : en bas sur téléphone (zone du pouce), à gauche sur grand écran
const TabBar = memo(function TabBar({ tab, onTab }) {
  return (
    <nav className="tabbar" aria-label="Navigation principale">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={`tab ${tab === t.id ? 'on' : ''}`}
          aria-current={tab === t.id ? 'page' : undefined}
          onClick={() => onTab(t.id)}
        >
          <svg className="tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {ICON[t.id]}
          </svg>
          <span className="tab-lbl">{t.label}</span>
        </button>
      ))}
    </nav>
  );
});

export default TabBar;
