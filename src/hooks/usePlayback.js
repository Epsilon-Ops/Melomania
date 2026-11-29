import { useEffect, useMemo, useRef, useState } from 'react';
import { playbackStore } from '../lib/playbackStore';
import { makeFallbackArt } from '../lib/artwork';

// Deux éléments audio : pendant un fondu, l'ancienne piste baisse pendant que la nouvelle monte.
export function usePlayback({ crossfade = false, fadeSec = 3 } = {}) {
  const elsRef = useRef(null);
  if (!elsRef.current) elsRef.current = [new Audio(), new Audio()];
  const els = elsRef.current;

  const act = useRef(0);
  const urls = useRef([null, null]);
  const loadedId = useRef(null);
  const fade = useRef(null);
  const raf = useRef(0);
  const intent = useRef(false);
  const handlers = useRef({});
  const mediaUrl = useRef(null);

  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off');
  const [volume, setVolume] = useState(() => Number(localStorage.getItem('mp.volume') ?? 1));
  const masterRef = useRef(volume);

  const current = queue[index] ?? null;
  const active = () => els[act.current];

  const setSrc = (slot, track) => {
    if (urls.current[slot]) URL.revokeObjectURL(urls.current[slot]);
    urls.current[slot] = URL.createObjectURL(track.file);
    els[slot].src = urls.current[slot];
    els[slot].volume = masterRef.current;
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
    els[f.to].volume = masterRef.current;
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

  const startCrossfade = (i) => {
    const track = queue[i];
    const from = act.current;
    const to = 1 - from;
    endFade();
    setSrc(to, track);
    els[to].volume = 0;
    els[to].currentTime = 0;
    els[to].play().catch(() => {});
    act.current = to;
    loadedId.current = track.id;
    fade.current = { from, to, start: performance.now(), dur: fadeSec * 1000 };
    setIndex(i);
    playbackStore.set({ time: 0, duration: track.duration || 0 });

    const tick = (now) => {
      const f = fade.current;
      if (!f) return;
      const t = Math.min(1, (now - f.start) / f.dur);
      els[f.from].volume = (1 - t) * masterRef.current;
      els[f.to].volume = t * masterRef.current;
      if (t >= 1) endFade();
      else raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  const onTime = (el) => {
    if (!crossfade || fade.current || repeat === 'one') return;
    const d = el.duration;
    if (!Number.isFinite(d) || d < fadeSec * 2) return;
    if (d - el.currentTime > fadeSec) return;
    const i = pickNext(true);
    if (i === -1 || i === index) return;
    startCrossfade(i);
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
        pause: () => isActive() && setPlaying(false),
        timeupdate: () => {
          if (!isActive()) return;
          playbackStore.set({ time: el.currentTime });
          handlers.current.onTime?.(el);
        },
        loadedmetadata: () => isActive() && playbackStore.set({ duration: Number.isFinite(el.duration) ? el.duration : 0 }),
        ended: () => isActive() && handlers.current.next(true),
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

  // Volume de l'application (persisté). Le volume système n'est pas accessible depuis le web.
  useEffect(() => {
    masterRef.current = volume;
    if (!fade.current) active().volume = volume;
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
    setSrc(act.current, current);
    loadedId.current = current.id;
    playbackStore.set({ time: 0, duration: current.duration || 0 });
    if (intent.current) active().play().catch(() => {});
    intent.current = false;
  }, [current?.id]);

  // Écran verrouillé, notifications, casque, voiture : on transmet la vraie pochette du titre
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
    if (!current) return;
    const el = active();
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const playAt = (list, i = 0) => {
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

  const cycleRepeat = () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));

  // Actions aux identités stables : les composants mémoïsés ne se redessinent pas inutilement
  const latest = useRef({});
  latest.current = { toggle, next: () => next(false), prev, seek, playAt, playNext, addToQueue, cycleRepeat, setVolume, setShuffle };
  const actions = useMemo(
    () => ({
      toggle: () => latest.current.toggle(),
      next: () => latest.current.next(),
      prev: () => latest.current.prev(),
      seek: (t) => latest.current.seek(t),
      playAt: (l, i) => latest.current.playAt(l, i),
      playNext: (t) => latest.current.playNext(t),
      addToQueue: (t) => latest.current.addToQueue(t),
      cycleRepeat: () => latest.current.cycleRepeat(),
      setVolume: (v) => latest.current.setVolume(v),
      setShuffle: (v) => latest.current.setShuffle(v),
    }),
    []
  );

  return { current, queue, index, playing, shuffle, repeat, volume, ...actions };
}
