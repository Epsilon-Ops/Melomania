import { useEffect, useState } from 'react';
import { THEMES } from '../config/themes';
import { persistStatus } from '../lib/persist';
import { getAllPending } from '../lib/db';
import { MODE_LABEL } from '../components/FullPlayer';

const MODES = ['off', 'fade', 'crossonority', 'dj'];
const MODE_DESC = {
  off: 'Les titres s’enchaînent sans transition.',
  fade: 'Fondu simple entre deux titres, durée réglable.',
  crossonority: 'Choisit le titre suivant compatible (BPM et tonalité) et cale le tempo.',
  dj: 'Mix sur la fin du titre : tempo calé, basses coupées pendant le mix.',
};

function Switch({ on, label, onChange }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

function Section({ title, icon, children }) {
  return (
    <section className="set-section">
      <h3>
        <span className="set-ico">{icon}</span>
        {title}
      </h3>
      <div className="set-body">{children}</div>
    </section>
  );
}

function Row({ title, desc, children }) {
  return (
    <div className="set-row">
      <div className="set-text">
        <strong>{title}</strong>
        {desc && <span>{desc}</span>}
      </div>
      {children}
    </div>
  );
}

// Réglages : groupés par thème d'usage
export default function SettingsView({ settings, update, onOpenCar, onExport, onImport }) {
  const [persisted, setPersisted] = useState(null);
  const [pending, setPending] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    persistStatus().then(setPersisted);
    getAllPending().then((l) => setPending(l.length));
  }, []);

  return (
    <div className="settings">
      <Section title="Apparence" icon="🎨">
        <div className="themes">
          {THEMES.map((t) => (
            <button
              key={t.id}
              className={`theme ${settings.themeId === t.id ? 'on' : ''} ${t.colors ? '' : 'is-cover'}`}
              style={t.colors ? { '--t1': t.colors[0], '--t2': t.colors[1], '--t3': t.colors[2], '--t4': t.colors[3] } : undefined}
              onClick={() => update({ themeId: t.id })}
              aria-pressed={settings.themeId === t.id}
            >
              <span className="theme-swatch" aria-hidden="true" />
              <span className="theme-name">{t.name}</span>
            </button>
          ))}
        </div>
        <p className="muted small">« Pochette » tire les 4 couleurs et le fond flou de la pochette du titre en cours.</p>
      </Section>

      <Section title="Lecture" icon="🎚">
        <div className="seg grid2">
          {MODES.map((m) => (
            <button key={m} className={settings.transition === m ? 'on' : ''} onClick={() => update({ transition: m })}>
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>
        <p className="muted small">{MODE_DESC[settings.transition]}</p>
        {settings.transition === 'dj' && (
          <div className="slider-row">
            <span>Durée du mix</span>
            <strong>{settings.djBars} mesures</strong>
            <input type="range" min="4" max="16" step="2" value={settings.djBars} onChange={(e) => update({ djBars: Number(e.target.value) })} />
          </div>
        )}
        <Row title="Reprise intelligente" desc="Chaque titre repart là où vous vous étiez arrêté.">
          <Switch on={settings.resume} label="Reprise intelligente" onChange={(v) => update({ resume: v })} />
        </Row>
        <Row title="Visualiseur" desc="Barres animées au rythme de la musique, dans le lecteur.">
          <Switch on={settings.visualizer} label="Visualiseur" onChange={(v) => update({ visualizer: v })} />
        </Row>
      </Section>

      <Section title="Mode voiture" icon="🚗">
        <Row title="Activer au lecteur" desc="Le lecteur s’ouvre en mode voiture : gros boutons, écran allumé.">
          <Switch on={settings.carMode} label="Mode voiture" onChange={(v) => update({ carMode: v })} />
        </Row>
        <button className="btn wide" onClick={onOpenCar}>
          Ouvrir maintenant
        </button>
      </Section>

      <Section title="Affichage" icon="⚡">
        <div className="seg">
          <button className={settings.fx === 'full' ? 'on' : ''} onClick={() => update({ fx: 'full' })}>
            Complets
          </button>
          <button className={settings.fx === 'light' ? 'on' : ''} onClick={() => update({ fx: 'light' })}>
            Légers
          </button>
        </div>
        <p className="muted small">Passez en « Légers » si les animations saccadent sur un vieil appareil.</p>
      </Section>

      <Section title="Sauvegarde" icon="💾">
        <p className="muted small">
          {persisted === true && 'Stockage protégé par le navigateur. '}
          {persisted === false && 'Stockage non protégé : le navigateur peut l’effacer si l’espace manque. '}
          La sauvegarde contient la structure, les réglages et les pochettes. Les fichiers audio restent sur l’appareil.
        </p>
        <div className="actions-row">
          <button
            className="btn small"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onExport();
              setBusy(false);
            }}
          >
            Exporter
          </button>
          <label className="btn small alt">
            Importer
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) onImport(f);
              }}
            />
          </label>
        </div>
        {pending > 0 && (
          <p className="muted small">{pending} titre(s) en attente : réimportez leurs fichiers pour retrouver leur rangement.</p>
        )}
      </Section>

      <Section title="Partage" icon="📤">
        <p className="muted small">
          Sur Android, installez Melomania (menu du navigateur › « Installer l’application ») pour l’afficher dans le menu
          Partager. Sur iPhone, ce partage demande une version native.
        </p>
      </Section>
    </div>
  );
}
