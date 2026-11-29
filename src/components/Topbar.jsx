// En-tête de page. large : grand titre (pages de premier niveau).
export default function Topbar({ title, subtitle, onBack, actions, large = false }) {
  return (
    <header className={`topbar ${large ? 'large' : ''}`}>
      <div className="topbar-row">
        {onBack && (
          <button className="ib" onClick={onBack} aria-label="Retour">
            ‹
          </button>
        )}
        <div className="topbar-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="topbar-actions">{actions}</div>
      </div>
    </header>
  );
}
