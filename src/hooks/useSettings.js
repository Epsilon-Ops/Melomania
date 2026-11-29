import { useEffect, useState } from 'react';
import { load, save } from '../lib/storage';
import { THEMES, DEFAULT_COLORS } from '../config/themes';

const KEY = 'mp.settings';
const DEFAULTS = {
  themeId: 'diamond',
  transition: 'off', // 'off' | 'fade' | 'crossonority' | 'dj'
  djBars: 8,
  visualizer: false,
  resume: true,
  carMode: false,
  fx: 'full', // 'full' | 'light'
};

// Écrit les 4 couleurs du thème dans les variables CSS --c1 à --c4
export function setThemeVars(colors) {
  const st = document.documentElement.style;
  colors.forEach((c, i) => st.setProperty(`--c${i + 1}`, c));
}

export function useSettings() {
  const [settings, setSettings] = useState(() => {
    const old = load(KEY, {});
    const s = { ...DEFAULTS, ...old };
    if (old.crossfade && !old.transition) s.transition = 'fade';
    if (!THEMES.some((t) => t.id === s.themeId)) s.themeId = 'diamond';
    return s;
  });

  useEffect(() => {
    save(KEY, settings);
    const r = document.documentElement;
    r.dataset.fx = settings.fx;
    r.dataset.theme = settings.themeId;
  }, [settings]);

  useEffect(() => {
    const t = THEMES.find((x) => x.id === settings.themeId);
    setThemeVars(t?.colors ?? DEFAULT_COLORS);
  }, [settings.themeId]);

  const update = (patch) => setSettings((s) => ({ ...s, ...patch }));
  return { settings, update };
}
