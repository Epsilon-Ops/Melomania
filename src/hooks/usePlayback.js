import { useEffect, useMemo, useRef, useState } from 'react';
import { playbackStore } from '../lib/playbackStore';
import { makeFallbackArt } from '../lib/artwork';
import { ensureGraph, graphReady, resumeAudio, setLevel, setBass } from '../lib/audioGraph';
import { compatible, rateFor, moveItem } from '../lib/mix';
import { getResume, setResume, dropResume, saveSession } from '../lib/resume';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Deux éléments audio. Un fondu fait passer l'ancien titre au nouveau.
// mode : 'off' | 'fade' (fondu) | 'crossonority' (titre compatible + tempo calé) | 'dj' (mix sur la fin, basses coupées)
export function usePlayback({ mode = 'off', fadeSec = 3, djBars = 8, graph = false, resume = true } = {}) {
  const elsRef = useRef(null);
  if (!elsRef.current) {
    elsRef.current = [new Audio(), new Audio()];
    elsRef.current.forEach((el) => (el.preservesPitch = true));
  }
  const els = elsRef.current;

  const act = useRef(0);
  const urls = useRef([null, null]);
  const loadedId = useRef(null);
  const fade = useRef(null);
  const raf = useRef(0);
  const intent = useRef(false);
  const handlers = useRef({});
  const mediaUrl = useRef(null);
  const levels = useRef([1, 1]);
  const pendingSeek = useRef(null);
  const lastSave = useRef(0);

  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off');
  const [volume, setVolume] = useState(() => Number(localStorage.getItem('mp.volume') ?? 1));
  const masterRef = useRef(volume);

  const current = queue[index] ?? null;
  const active = () => els[act.current];

  // État le plus récent, lu par les gestionnaires d'événements
  const latest = useRef({});

  const applyLevel = (slot) => setLevel(slot, els[slot], levels.current[slot] * masterRef.current);

  // Appelé depuis un geste utilisateur : débloque l'audio et crée le graphe si nécessaire
  const prepare = () => {
    resumeAudio();
    if (latest.current.graph && !graphReady() && ensureGraph(els)) els.forEach((_, s) => applyLevel(s));
  };

  const saveNow = () => {
    const L = latest.current;
    if (!L.current) return;
    const t = active().currentTime || 0;
    if (L.resume) setResume(L.current.id, t);
    saveSession({ ids: L.queue.map((x) => x.id), index: L.index, time: t });
  };

  const setSrc = (slot, track) => {
    if (urls.current[slot]) URL.revokeObjectURL(urls.current[slot]);
    urls.current[slot] = URL.createObjectURL(track.file);
    els[slot].src = urls.current[slot];
    applyLevel(slot);
  };

  const clearSlot = (slot) => {
    els[slot].pause();
    els[slot].removeAttribute('src');
    els[slot].load();
    if (urls.current[slot]) {
      URL.revokeObjectURL(urls.current[slot]);
      urls.current[slot] = null;
    }
  };

  const endFade = () => {
    const f = fade.current;
    if (!f) return;
    cancelAnimationFrame(raf.current);
    fade.current = null;
    clearSlot(f.from);
    levels.current[f.to] = 1;
    applyLevel(f.to);
    setBass(f.to, 0);
  };

  const pickNext = (fromEnd) => {
    const n = queue.length;
    if (!n) return -1;
    if (repeat === 'one' && fromEnd) return index;
    if (shuffle && n > 1) {
      let i;
      do {
        i = Math.floor(Math.random() * n);
      } while (i === index);
      return i;
    }
    if (index + 1 < n) return index + 1;
    return repeat === 'all' ? 0 : -1;
  };

  // Durée du fondu : en mode DJ, un nombre entier de mesures au tempo du titre sortant
  const fadeWindow = (L, track) =>
    L.mode === 'dj' && track?.analysis?.bpm ? clamp((L.djBars * 4 * 60) / track.analysis.bpm, 6, 30) : L.fadeSec;

  const startCrossfade = ({ i, track, dur, out }) => {
    const from = act.current;
    const to = 1 - from;
    const isDj = latest.current.mode === 'dj';
    endFade();
    setSrc(to, track);
    els[to].playbackRate = rateFor(out?.analysis, track.analysis, latest.current.mode);
    levels.current[to] = 0;
    applyLevel(to);
    if (isDj) setBass(to, -24);
    els[to].currentTime = 0;
    els[to].play().catch(() => {});
    act.current = to;
    loadedId.current = track.id;
    fade.current = { from, to, start: performance.now(), dur: dur * 1000, rate: els[to].playbackRate, isDj };
    setIndex(i);
    playbackStore.set({ time: 0, duration: track.duration || 0 });

    const tick = (now) => {
      const f = fade.current;
      if (!f) return;
      const t = Math.min(1, (now - f.start) / f.dur);
      levels.current[f.from] = 1 - t;
      levels.current[f.to] = t;
      applyLevel(f.from);
      applyLevel(f.to);
      // Le tempo entrant rejoint 1.0 à la fin du fondu
      els[f.to].playbackRate = f.rate + (1 - f.rate) * t;
      if (f.isDj) {
        setBass(f.from, -24 * clamp((t - 0.5) * 2, 0, 1));
        setBass(f.to, -24 * clamp(1 - t * 2, 0, 1));
      }
      if (t >= 1) endFade();
      else raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  // Appelé pendant la lecture : décide quand et vers quel titre basculer
  const onTime = (el) => {
    const L = latest.current;
    if (L.mode === 'off' || fade.current || L.repeat === 'one' || !L.current) return;
    const d = el.duration;
    if (!Number.isFinite(d) || d < 20) return;
    const win = fadeWindow(L, L.current);
    if (d - el.currentTime > win) return;

    let i = pickNext(true);
    if (i === -1 || i === L.index) return;
    let track = L.queue[i];

    // Crossonority : on choisit le premier titre compatible de la file et on le place juste après
    if (L.mode === 'crossonority' && !L.shuffle && L.current.analysis) {
      const j = L.queue.findIndex((t, k) => k > L.index && compatible(L.current.analysis, t.analysis));
      if (j !== -1) {
        setQueue((q) => moveItem(q, j, L.index + 1));
        track = L.queue[j];
        i = L.index + 1;
      }
    }
    startCrossfade({ i, track, dur: win, out: L.current });
  };

  const next = (fromEnd = false) => {
    const i = pickNext(fromEnd);
    if (i === -1) {
      active().pause();
      return;
    }
    if (i === index) {
      active().currentTime = 0;
      active().play().catch(() => {});
      return;
    }
    intent.current = fromEnd || playing;
    setIndex(i);
  };

  const prev = () => {
    const el = active();
    if (el.currentTime > 3 || index <= 0) {
      el.currentTime = 0;
      return;
    }
    intent.current = playing;
    setIndex(index - 1);
  };

  handlers.current = { next, prev, onTime };

  // Événements audio : seul l'élément actif alimente l'état
  useEffect(() => {
    const cleanups = els.map((el, slot) => {
      const isActive = () => act.current === slot;
      const on = {
        play: () => isActive() && setPlaying(true),
        pause: () => {
          if (!isActive()) return;
          setPlaying(false);
          saveNow();
        },
        timeupdate: () => {
          if (!isActive()) return;
          playbackStore.set({ time: el.currentTime });
          const now = Date.now();
          if (now - lastSave.current > 3000) {
            lastSave.current = now;
            saveNow();
          }
          handlers.current.onTime?.(el);
        },
        loadedmetadata: () => {
          if (!isActive()) return;
          const d = Number.isFinite(el.duration) ? el.duration : 0;
          playbackStore.set({ duration: d });
          if (pendingSeek.current != null) {
            el.currentTime = pendingSeek.current;
            pendingSeek.current = null;
          } else if (latest.current.resume && !fade.current && latest.current.current) {
            // Reprise : on repart de la dernière position (sauf début ou fin de titre)
            const p = getResume(latest.current.current.id);
            if (p > 5 && p < d - 15) el.currentTime = p;
          }
          playbackStore.set({ time: el.currentTime });
        },
        ended: () => {
          if (!isActive()) return;
          if (latest.current.current) dropResume(latest.current.current.id);
          handlers.current.next(true);
        },
      };
      Object.entries(on).forEach(([e, fn]) => el.addEventListener(e, fn));
      return () => Object.entries(on).forEach(([e, fn]) => el.removeEventListener(e, fn));
    });
    return () => {
      cleanups.forEach((f) => f());
      els.forEach((el) => el.pause());
      cancelAnimationFrame(raf.current);
      if (mediaUrl.current) URL.revokeObjectURL(mediaUrl.current);
    };
  }, []);

  // Volume de l'application (persisté)
  useEffect(() => {
    masterRef.current = volume;
    applyLevel(0);
    applyLevel(1);
    localStorage.setItem('mp.volume', String(volume));
  }, [volume]);

  // Chargement de la piste courante (sauf si le fondu l'a déjà lancée)
  useEffect(() => {
    if (!current) {
      endFade();
      clearSlot(act.current);
      loadedId.current = null;
      playbackStore.set({ time: 0, duration: 0 });
      return;
    }
    if (loadedId.current === current.id) return;
    endFade();
    els[act.current].playbackRate = 1;
    levels.current[act.current] = 1;
    setSrc(act.current, current);
    loadedId.current = current.id;
    playbackStore.set({ time: 0, duration: current.duration || 0 });
    if (intent.current) active().play().catch(() => {});
    intent.current = false;
  }, [current?.id]);

  // Écran verrouillé, notifications, casque, voiture : la vraie pochette du titre
  useEffect(() => {
    if (!current || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    let alive = true;
    (async () => {
      const blob = current.cover ?? (await makeFallbackArt(current.title));
      if (!alive) return;
      if (mediaUrl.current) URL.revokeObjectURL(mediaUrl.current);
      mediaUrl.current = URL.createObjectURL(blob);
      ms.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artist,
        album: current.album,
        artwork: [{ src: mediaUrl.current, sizes: '512x512', type: blob.type || 'image/png' }],
      });
    })();
    ms.setActionHandler('play', () => active().play().catch(() => {}));
    ms.setActionHandler('pause', () => active().pause());
    ms.setActionHandler('nexttrack', () => handlers.current.next());
    ms.setActionHandler('previoustrack', () => handlers.current.prev());
    return () => {
      alive = false;
    };
  }, [current?.id]);

  const toggle = () => {
    prepare();
    if (!current) return;
    const el = active();
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const playAt = (list, i = 0) => {
    prepare();
    const target = list[i];
    if (!target) return;
    if (target.id === current?.id) {
      active().currentTime = 0;
      active().play().catch(() => {});
      setQueue(list);
      setIndex(i);
      return;
    }
    intent.current = true;
    setQueue(list);
    setIndex(i);
  };

  const playNext = (track) => {
    if (!queue.length) return playAt([track], 0);
    setQueue((q) => {
      const c = [...q];
      c.splice(index + 1, 0, track);
      return c;
    });
  };

  const addToQueue = (track) => {
    if (!queue.length) return playAt([track], 0);
    setQueue((q) => [...q, track]);
  };

  const seek = (t) => {
    active().currentTime = t;
    playbackStore.set({ time: t });
  };

  // Restaure une session (file, titre, position) sans lancer la lecture
  const restore = (list, i, time) => {
    pendingSeek.current = time > 0 ? time : null;
    intent.current = false;
    setQueue(list);
    setIndex(i);
  };

  const cycleRepeat = () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));

  latest.current = {
    queue,
    index,
    current,
    mode,
    fadeSec,
    djBars,
    graph,
    resume,
    repeat,
    shuffle,
    toggle,
    next: () => {
      prepare();
      next(false);
    },
    prev,
    seek,
    playAt,
    playNext,
    addToQueue,
    cycleRepeat,
    setVolume,
    setShuffle,
    restore,
  };

  // Identités stables : les composants mémoïsés ne se redessinent pas inutilement
  const actions = useMemo(() => {
    const L = () => latest.current;
    return {
      toggle: () => L().toggle(),
      next: () => L().next(),
      prev: () => L().prev(),
      seek: (t) => L().seek(t),
      playAt: (l, i) => L().playAt(l, i),
      playNext: (t) => L().playNext(t),
      addToQueue: (t) => L().addToQueue(t),
      cycleRepeat: () => L().cycleRepeat(),
      setVolume: (v) => L().setVolume(v),
      setShuffle: (v) => L().setShuffle(v),
      restore: (l, i, t) => L().restore(l, i, t),
    };
  }, []);

  return { current, queue, index, playing, shuffle, repeat, volume, ...actions };
}
