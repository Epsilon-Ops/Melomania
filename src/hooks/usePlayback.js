import { useEffect, useRef, useState } from 'react';

// Deux éléments audio : pendant un fondu, l'ancienne piste baisse pendant que
// la nouvelle monte. Les volumes sont mis à jour via requestAnimationFrame.
export function usePlayback({ crossfade = false, fadeSec = 3 } = {}) {
  const elsRef = useRef(null);
  if (!elsRef.current) elsRef.current = [new Audio(), new Audio()];
  const els = elsRef.current;

  const act = useRef(0); // emplacement (0 ou 1) de l'élément qui joue
  const urls = useRef([null, null]);
  const loadedId = useRef(null); // piste chargée sur l'élément actif
  const fade = useRef(null); // fondu en cours { from, to, start, dur }
  const raf = useRef(0);
  const intent = useRef(false); // lancer automatiquement la piste chargée
  const handlers = useRef({});

  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off'); // 'off' | 'all' | 'one'
  // Volume de l'application (persisté). Le volume système ne peut pas être piloté depuis le web.
  const [volume, setVolumeState] = useState(() => Number(localStorage.getItem('mp.volume') ?? 1));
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
    setTime(0);
    setDuration(track.duration || 0);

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

  // Appelé à chaque timeupdate : déclenche le fondu quand la fin approche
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

  // Événements des deux éléments (seul l'élément actif met à jour l'interface)
  useEffect(() => {
    const cleanups = els.map((el, slot) => {
      const isActive = () => act.current === slot;
      const on = {
        play: () => isActive() && setPlaying(true),
        pause: () => isActive() && setPlaying(false),
        timeupdate: () => {
          if (!isActive()) return;
          setTime(el.currentTime);
          handlers.current.onTime?.(el);
        },
        loadedmetadata: () => isActive() && setDuration(Number.isFinite(el.duration) ? el.duration : 0),
        ended: () => isActive() && handlers.current.next(true),
      };
      Object.entries(on).forEach(([e, fn]) => el.addEventListener(e, fn));
      return () => Object.entries(on).forEach(([e, fn]) => el.removeEventListener(e, fn));
    });
    return () => {
      cleanups.forEach((f) => f());
      els.forEach((el) => el.pause());
      cancelAnimationFrame(raf.current);
    };
  }, []);

  // Applique le volume au morceau en cours (sans casser un fondu en cours)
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
      setTime(0);
      setDuration(0);
      return;
    }
    if (loadedId.current === current.id) return;
    endFade();
    setSrc(act.current, current);
    loadedId.current = current.id;
    setTime(0);
    setDuration(current.duration || 0);
    if (intent.current) active().play().catch(() => {});
    intent.current = false;
  }, [current?.id]);

  // Contrôles système (écran verrouillé, casque, voiture)
  useEffect(() => {
    if (!current || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({ title: current.title, artist: current.artist, album: current.album });
    ms.setActionHandler('play', () => active().play().catch(() => {}));
    ms.setActionHandler('pause', () => active().pause());
    ms.setActionHandler('nexttrack', () => handlers.current.next());
    ms.setActionHandler('previoustrack', () => handlers.current.prev());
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
    setTime(t);
  };

  const cycleRepeat = () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));

  return {
    current,
    queue,
    index,
    playing,
    time,
    duration,
    shuffle,
    repeat,
    setShuffle,
    cycleRepeat,
    playAt,
    toggle,
    next: () => next(false),
    prev,
    seek,
    playNext,
    addToQueue,
    volume,
    setVolume: setVolumeState,
  };
}
