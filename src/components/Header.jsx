// En-tête : titre, sous-titre, retour et actions. Boutons de 52 px minimum pour le tactile.
export default function Header({ title, subtitle, onBack, actions }) {
  return (
    <header className="hdr">
      <div className="hdr-row">
        {onBack ? (
          <button className="hdr-btn" onClick={onBack} aria-label="Retour">
            ‹
          </button>
        ) : (
          <span className="hdr-logo" aria-hidden="true">
            ◆
          </span>
        )}
        <div className="hdr-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="hdr-actions">{actions}</div>
      </div>
    </header>
  );
}
