export default function Sheet({ title, onClose, left, right, full = false, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className={`sheet ${full ? 'full' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-handle" />
        <header className="sheet-head">
          <div className="side">{left ?? <button className="link" onClick={onClose}>Fermer</button>}</div>
          <h3>{title}</h3>
          <div className="side right">{right}</div>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}
