// Reprise intelligente : position de chaque titre, et dernière session (file + position)
import { load, save } from './storage';

const RES = 'mp.resume';
const SES = 'mp.session';

export const getResume = (id) => load(RES, {})[id] ?? 0;

export function setResume(id, time) {
  const m = load(RES, {});
  m[id] = Math.round(time);
  save(RES, m);
}

export function dropResume(id) {
  const m = load(RES, {});
  delete m[id];
  save(RES, m);
}

export const saveSession = (s) => save(SES, s);
export const loadSession = () => load(SES, null);
