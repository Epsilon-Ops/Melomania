import { useEffect, useState } from 'react';
import { load, save } from '../lib/storage';
import { THEMES } from '../config/themes';

const KEY = 'mp.settings';
const DEFAULTS = {
  themeId: 'green',
  crossfade: false,
  fadeSec: 3,
  carMode: false, // mode voiture : gros boutons, écran allumé, s'ouvre depuis le lecteur
  fx: 'full', // 'full' : effets complets | 'light' : effets réduits (plus fluide sur vieux appareils)
};

export function useSettings() {
  const [settings, setSettings] = useState(() => ({ ...DEFAULTS, ...load(KEY, {}) }));

  useEffect(() => {
    save(KEY, settings);
    document.documentElement.dataset.fx = settings.fx;
  }, [settings]);

  // Thème appliqué via les variables CSS (aucun rechargement)
  useEffect(() => {
    const theme = THEMES.find((t) => t.id === settings.themeId) ?? THEMES[0];
    const style = document.documentElement.style;
    style.setProperty('--accent', theme.accent);
    style.setProperty('--accent-2', theme.accent2);
    style.setProperty('--shadow-col', theme.shadow);
  }, [settings.themeId]);

  const update = (patch) => setSettings((s) => ({ ...s, ...patch }));

  return { settings, update };
}
