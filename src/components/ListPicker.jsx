import Sheet from './Sheet';
import Icon from './Icon';

// Liste de choix (playlist, dossier...) dans une feuille modale. depth indente l'arborescence.
export default function ListPicker({ title, items, onPick, onClose, emptyText = '' }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="group">
        {items.map((it) => (
          <button
            key={it.id ?? 'none'}
            className="row menu-item"
            style={{ paddingLeft: 14 + (it.depth ?? 0) * 22 }}
            onClick={() => onPick(it.id)}
          >
            {it.icon && (
              <span className="pick-icon" style={{ background: `color-mix(in srgb, ${it.color} 22%, transparent)` }}>
                <Icon name={it.icon} size={18} color={it.color} />
              </span>
            )}
            <span className="grow ellipsis">{it.label}</span>
            {it.count !== undefined && <span className="muted small">{it.count}</span>}
          </button>
        ))}
        {!items.length && <p className="muted small pad">{emptyText}</p>}
      </div>
    </Sheet>
  );
}
