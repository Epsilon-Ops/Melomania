import { THEMES } from '../config/themes';

export default function OptionsPanel({ settings, update, onOpenCar }) {
  return (
    <div className="options">
      <section className="card">
        <h3>🎨 Thème</h3>
        <p className="muted small">La couleur principale de toute l’application.</p>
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
            <h3>🚗 Mode voiture</h3>
            <p className="muted small">
              Écran géant, gros boutons, écran qui reste allumé. Le lecteur s’ouvre alors en mode voiture.
            </p>
          </div>
          <button
            role="switch"
            aria-checked={settings.carMode}
            aria-label="Mode voiture"
            className={`toggle ${settings.carMode ? 'on' : ''}`}
            onClick={() => update({ carMode: !settings.carMode })}
          />
        </div>
        <button className="btn-3d wide mt" onClick={onOpenCar}>
          Ouvrir maintenant
        </button>
      </section>

      <section className="card">
        <div className="switch-row">
          <div>
            <h3>✨ Fondu enchaîné</h3>
            <p className="muted small">La chanson suivante entre en fondu pendant que la précédente s’éteint.</p>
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
          </div>
        )}
      </section>

      <section className="card">
        <h3>⚡ Effets visuels</h3>
        <p className="muted small">Réduisez les effets si l’animation saccade sur un vieil appareil.</p>
        <div className="seg">
          <button className={settings.fx === 'full' ? 'on' : ''} onClick={() => update({ fx: 'full' })}>
            Complets
          </button>
          <button className={settings.fx === 'light' ? 'on' : ''} onClick={() => update({ fx: 'light' })}>
            Légers
          </button>
        </div>
      </section>

      <section className="card">
        <h3>📤 Partager vers Melomania</h3>
        <p className="muted small">
          Sur Android : installez Melomania (menu du navigateur › « Installer l’application »). Elle apparaît alors
          dans le menu Partager, à côté de WhatsApp ou de vos autres applis.
        </p>
        <p className="muted small">
          Sur iPhone, Safari ne propose pas le partage vers une page web : cette intégration demande une version native
          de l’application (voir la note dans la réponse).
        </p>
      </section>
    </div>
  );
}
