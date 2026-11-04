import { useEffect, useSyncExternalStore } from 'react';
import { applySettingsToDocument, getSettings, setSettings, subscribeSettings } from '../store/settingsStore.js';

// Réglages réactifs : relecture automatique et application au document.
export function useSettings() {
  const s = useSyncExternalStore(subscribeSettings, getSettings, getSettings);
  useEffect(() => {
    applySettingsToDocument(s);
  }, [s]);
  return [s, setSettings];
}
