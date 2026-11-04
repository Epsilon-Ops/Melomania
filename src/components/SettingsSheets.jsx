import { PRESETS, BANDS } from '../services/audio/Equalizer.js';
import { FONTS, HOME_SECTIONS, RINGS, THEMES } from '../store/settingsStore.js';
import { Glyph, Sheet, SortableList } from './ui.jsx';
import { moveUpNext } from '../services/audio/QueueManager.js';

const Chips = ({ items, value, onPick, label }) => (
  <div className="chips" role="group" aria-label={label}>
    {items.map((it) => (
      <button key={it.id} type="button" className={`chip${value === it.id ? ' is-on' : ''}`} aria-pressed={value === it.id} onClick={() => onPick(it.id)}>
        {it.label}
      </button>
    ))}
  </div>
);

// Réglages généraux : thème, police, anneaux, fondus, accueil, sauvegarde.
export function SettingsSheet({ settings, setSettings, onClose, onExport, onImport, onOpenTrash, onOpenStats, onOpenDuplicates }) {
  const set = (patch) => setSettings(patch);
  const order = settings.homeOrder;
  const hidden = settings.homeHidden;
  const sections = order.map((id) => HOME_SECTIONS.find((s) => s.id === id)).filter(Boolean);

  const toggleSection = (id) =>
    set({ homeHidden: hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id] });

  return (
    <Sheet title="Réglages" onClose={onClose}>
      <div className="settings">
        <h3 className="h-small">Apparence</h3>
        <div className="theme-grid" role="group" aria-label="Thème">
          {THEMES.map((t) => (
            <button key={t.id} type="button" className={`theme-swatch${settings.theme === t.id ? ' is-on' : ''}`} data-theme-preview={t.id} onClick={() => set({ theme: t.id })} aria-pressed={settings.theme === t.id}>
              <span className="theme-dot" />
              {t.label}
            </button>
          ))}
        </div>

        <span className="field-label">Police</span>
        <Chips items={FONTS} value={settings.font} onPick={(font) => set({ font })} label="Police" />

        <span className="field-label">Anneaux autour de la pochette</span>
        <Chips items={RINGS} value={settings.rings} onPick={(rings) => set({ rings })} label="Anneaux" />

        <span className="field-label">Visualiseur</span>
        <Chips
          items={[
            { id: 'bars', label: 'Barres' },
            { id: 'wave', label: 'Onde' },
            { id: 'off', label: 'Désactivé' },
          ]}
          value={settings.visualizer}
          onPick={(visualizer) => set({ visualizer })}
          label="Visualiseur"
        />

        <h3 className="h-small">Transitions</h3>
        <label className="range-field">
          <span>Fondu enchaîné · {settings.crossfade} s</span>
          <input type="range" min="0" max="12" step="1" value={settings.crossfade} onChange={(e) => set({ crossfade: Number(e.target.value) })} />
        </label>
        <label className="range-field">
          <span>Fondu d'entrée · {settings.fadeIn} s</span>
          <input type="range" min="0" max="6" step="0.5" value={settings.fadeIn} onChange={(e) => set({ fadeIn: Number(e.target.value) })} />
        </label>
        <label className="range-field">
          <span>Fondu de sortie · {settings.fadeOut} s</span>
          <input type="range" min="0" max="6" step="0.5" value={settings.fadeOut} onChange={(e) => set({ fadeOut: Number(e.target.value) })} />
        </label>
        <p className="hint">Le fondu de sortie est ignoré quand le fondu enchaîné est actif.</p>

        <h3 className="h-small">Accueil</h3>
        <p className="hint">Affiche, masque et ordonne les sections (glisse la poignée).</p>
        <SortableList
          className="section-sort"
          items={sections}
          getKey={(s) => s.id}
          onMove={(from, to) => set({ homeOrder: moveUpNext(order, from, to) })}
          render={(s) => (
            <label className="check-row">
              <input type="checkbox" checked={!hidden.includes(s.id)} onChange={() => toggleSection(s.id)} />
              <span>{s.label}</span>
            </label>
          )}
        />

        <label className="check-row">
          <input type="checkbox" checked={settings.showHidden} onChange={(e) => set({ showHidden: e.target.checked })} />
          <span>Afficher les titres masqués</span>
        </label>

        <h3 className="h-small">Outils</h3>
        <div className="tool-grid">
          <button type="button" className="pill" onClick={onOpenStats}><Glyph name="chart" size={16} /> Statistiques</button>
          <button type="button" className="pill" onClick={onOpenTrash}><Glyph name="restore" size={16} /> Corbeille</button>
          <button type="button" className="pill" onClick={onOpenDuplicates}><Glyph name="copy" size={16} /> Doublons</button>
          <button type="button" className="pill" onClick={onExport}><Glyph name="download" size={16} /> Sauvegarder</button>
          <label className="pill">
            <Glyph name="upload" size={16} /> Restaurer
            <input type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onImport(f); }} />
          </label>
        </div>
        <p className="hint">La sauvegarde contient les métadonnées (titres, dossiers, playlists, historique). Les fichiers audio restent sur l'appareil : réimporte-les après une restauration sur un nouvel appareil.</p>
      </div>
    </Sheet>
  );
}

// Égaliseur 5 bandes + booster de basses + préréglages.
export function EqualizerSheet({ settings, setSettings, engine, onClose }) {
  const apply = (patch) => setSettings(patch);
  const bands = settings.eqBands;

  const setBand = (i, db) => {
    const next = [...bands];
    next[i] = db;
    apply({ eqBands: next, eqPreset: 'custom' });
    engine.setBand(i, settings.eqOn ? db : 0);
  };

  const applyPreset = (id) => {
    const p = PRESETS[id];
    apply({ eqPreset: id, eqBands: [...p.bands], eqBass: p.bass });
    p.bands.forEach((db, i) => engine.setBand(i, settings.eqOn ? db : 0));
    engine.setBass(settings.eqOn ? p.bass : 0);
  };

  const setBass = (db) => {
    apply({ eqBass: db, eqPreset: 'custom' });
    engine.setBass(settings.eqOn ? db : 0);
  };

  const toggle = (on) => {
    apply({ eqOn: on });
    bands.forEach((db, i) => engine.setBand(i, on ? db : 0));
    engine.setBass(on ? settings.eqBass : 0);
  };

  const labels = ['60', '230', '910', '3,6k', '14k'];

  return (
    <Sheet title="Égaliseur" onClose={onClose}>
      <div className="eq-head">
        <label className="switch">
          <input type="checkbox" checked={settings.eqOn} onChange={(e) => toggle(e.target.checked)} />
          <span>{settings.eqOn ? 'Activé' : 'Désactivé'}</span>
        </label>
        {!engine.hasWebAudio && <span className="hint">Non disponible sur ce navigateur.</span>}
      </div>

      <div className="chips chips--scroll" role="group" aria-label="Préréglages">
        {Object.entries(PRESETS).map(([id, p]) => (
          <button key={id} type="button" className={`chip${settings.eqPreset === id ? ' is-on' : ''}`} onClick={() => applyPreset(id)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="eq-bands">
        <label className="eq-band eq-band--bass">
          <input type="range" min="-6" max="12" step="1" value={settings.eqBass} onChange={(e) => setBass(Number(e.target.value))} aria-label="Booster de basses" />
          <span>Basses</span>
          <b>{settings.eqBass > 0 ? '+' : ''}{settings.eqBass} dB</b>
        </label>
        {BANDS.map((f, i) => (
          <label key={f} className="eq-band">
            <input type="range" min="-12" max="12" step="1" value={bands[i]} onChange={(e) => setBand(i, Number(e.target.value))} aria-label={`Bande ${labels[i]} Hz`} />
            <span>{labels[i]}</span>
            <b>{bands[i] > 0 ? '+' : ''}{bands[i]}</b>
          </label>
        ))}
      </div>
      <p className="hint">Les réglages s'appliquent à la lecture en cours et aux suivantes.</p>
    </Sheet>
  );
}

// File « Ensuite » : réordonner ou retirer les titres prévus.
export function QueueSheet({ pb, byId, coverOf, onClose }) {
  const items = pb.upNext.map((id) => byId.get(id)).filter(Boolean);
  return (
    <Sheet title="File d'attente" onClose={onClose}>
      {items.length === 0 ? (
        <p className="hint">Aucun titre prévu. Glisse un titre vers la gauche pour le jouer ensuite.</p>
      ) : (
        <SortableList
          items={items}
          getKey={(t) => t.id}
          onMove={(from, to) => pb.reorderUpNext(from, to)}
          render={(t) => (
            <div className="queue-row">
              <span className="queue-title truncate">{t.title}</span>
              <small className="truncate">{t.artists}</small>
              <button type="button" className="ico-btn sm" onClick={() => pb.removeUpNext(t.id)} aria-label={`Retirer ${t.title}`}>
                <Glyph name="close" size={15} />
              </button>
            </div>
          )}
        />
      )}
      <p className="hint">Ces titres passent avant la liste en cours, sans modifier tes playlists.</p>
    </Sheet>
  );
}

// Ajouter la sélection à une playlist.
export function BatchPlaylistSheet({ playlists, count, onPick, onClose, title }) {
  return (
    <Sheet title={title ?? `Ajouter ${count} titre${count > 1 ? 's' : ''} à une playlist`} onClose={onClose}>
      {playlists.length === 0 ? (
        <p className="hint">Rien ici pour l'instant.</p>
      ) : (
        <div className="opt-list">
          {playlists.map((p) => (
            <button key={p.id} type="button" className="opt" onClick={() => onPick(p.id)}>
              <span className="opt-ico" style={{ background: p.color || '#00E5FF', color: p.color || '#00E5FF' }}>
                <Glyph name="list" size={20} />
              </span>
              <span className="opt-text">
                <strong>{p.name}</strong>
                <small>{p.trackIds.length} titre(s)</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

