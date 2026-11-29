import { useSyncExternalStore } from 'react';

// Progression de lecture stockée hors React : la position change 4 fois par seconde,
// seuls les composants qui l'affichent se redessinent (pas toute l'application).
let state = { time: 0, duration: 0 };
const subs = new Set();

export const playbackStore = {
  get: () => state,
  set(patch) {
    const next = { ...state, ...patch };
    if (next.time === state.time && next.duration === state.duration) return;
    state = next;
    subs.forEach((f) => f());
  },
  subscribe(f) {
    subs.add(f);
    return () => subs.delete(f);
  },
};

export const usePlaybackProgress = () => useSyncExternalStore(playbackStore.subscribe, playbackStore.get);
