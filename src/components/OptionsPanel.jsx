import { THEMES } from '../config/themes';

export default function OptionsPanel({ settings, update }) {
  return (
    <div className="options">
      <section className="card">
        <h3>🎨 Thème</h3>
        <p className="muted small">Choisissez la couleur principale de l’application.</p>
        <div className="theme-grid">
          {THEMES.map((t) => (
            <button
              key={t.id}
              className={`swatch ${settings.themeId === t.id ? 'on' : ''}`}
              style={{ '--sw': t.accent, '--sw2': t.accent2 }}
              onClick={() => update({ themeId: t.id })}
            >
              <span className="sw-dot" />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="switch-row">
          <div>
            <h3>✨ Fondu enchaîné</h3>
            <p className="muted small">
              La chanson suivante entre en fondu pendant que la précédente s’éteint.
            </p>
          </div>
          <button
            role="switch"
            aria-checked={settings.crossfade}
            aria-label="Fondu enchaîné"
            className={`toggle ${settings.crossfade ? 'on' : ''}`}
            onClick={() => update({ crossfade: !settings.crossfade })}
          />
        </div>

        {settings.crossfade && (
          <div className="fade-set">
            <div className="switch-row">
              <span>Début du fondu</span>
              <strong>{settings.fadeSec} s avant la fin</strong>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              step="1"
              value={settings.fadeSec}
              onChange={(e) => update({ fadeSec: Number(e.target.value) })}
            />
            <div className="times">
              <span>1 s</span>
              <span>10 s</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
