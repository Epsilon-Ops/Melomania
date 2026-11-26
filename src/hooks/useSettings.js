import { useEffect, useState } from 'react';
import { load, save } from '../lib/storage';
import { THEMES } from '../config/themes';

const KEY = 'mp.settings';
const DEFAULTS = { themeId: 'blue', crossfade: false, fadeSec: 3 };

export function useSettings() {
  const [settings, setSettings] = useState(() => ({ ...DEFAULTS, ...load(KEY, {}) }));

  useEffect(() => {
    save(KEY, settings);
  }, [settings]);

  // Applique le thème en changeant les variables CSS (aucun rechargement)
  useEffect(() => {
    const theme = THEMES.find((t) => t.id === settings.themeId) ?? THEMES[0];
    const style = document.documentElement.style;
    style.setProperty('--accent', theme.accent);
    style.setProperty('--accent-2', theme.accent2);
  }, [settings.themeId]);

  const update = (patch) => setSettings((s) => ({ ...s, ...patch }));

  return { settings, update };
}
