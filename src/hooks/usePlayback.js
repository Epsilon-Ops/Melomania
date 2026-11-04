import { useEffect, useRef, useState } from 'react';
import { loadYT } from '../lib/youtube.js';
import { SKIP } from '../lib/core.js';
import { AudioEngine } from '../services/audio/AudioEngine.js';
import { moveUpNext, nextIndex, shuffled } from '../services/audio/QueueManager.js';
import { shouldCrossfade, shouldFadeOut } from '../services/audio/CrossfadeManager.js';

// Une seule instance du moteur pour toute l'app (les éléments audio ne se recréent pas).
let engineSingleton = null;
const getEngine = () => {
  if (!engineSingleton) {
    engineSingleton = new AudioEngine();
    engineSingleton.init();
  }
  return engineSingleton;
};

// Moteur de lecture : audio (deux decks pour le fondu enchaîné) + YouTube.
export function usePlayback({ byId, srcFor, notify, onPlayed, onMeta, onListen, settings }) {
  const engine = getEngine();
  const ytRef = useRef(null);
  const ytHostRef = useRef(null);
  const latest = useRef({});
  const handlers = useRef({});

  const [currentId, setCurrentId] = useState(null);
  const [queue, setQueue] = useState([]);
  const [upNext, setUpNext] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.9);
  const [rate, setRateState] = useState(1);
  const [repeat, setRepeatState] = useState('all'); // 'off' | 'all' | 'one' | 'n'
  const [repeatN, setRepeatN] = useState(2);
  const [shuffle, setShuffle] = useState(false);
  const [sleepEndsAt, setSleepEndsAt] = useState(null);
  const [abA, setAbA] = useState(null);
  const [abB, setAbB] = useState(null);

  const current = currentId ? byId.get(currentId) ?? null : null;

  // Références lues par les callbacks asynchrones (événements audio, YouTube, timers).
  const R = useRef({});
  R.current = {
    cur: current, queue, upNext, repeat, repeatN, shuffle, volume, rate,
    playing, abA, abB, settings, byId, notify, onPlayed, onMeta, onListen, srcFor,
  };

  const activeRef = useRef(0);
  const xfadeRef = useRef(false);
  const xfadeDoneRef = useRef(null);
  const fadeOutRef = useRef(false);
  const playCountRef = useRef(0);
  const listenRef = useRef({ id: null, pending: 0, lastT: 0 });

  const el = () => engine.deck(activeRef.current).el;
  const isYT = () => R.current.cur?.type === 'youtube';

  const getTime = () => {
    if (isYT()) return ytRef.current?.getCurrentTime?.() ?? 0;
    return el().currentTime || 0;
  };

  const resume = () => {
    if (isYT()) ytRef.current?.playVideo?.();
    else engine.play(activeRef.current);
  };

  const pause = () => {
    if (isYT()) ytRef.current?.pauseVideo?.();
    else engine.pause(activeRef.current);
  };

  const pauseAll = () => {
    engine.pause(0);
    engine.pause(1);
    try {
      ytRef.current?.pauseVideo?.();
    } catch {
      /* lecteur YouTube pas prêt */
    }
  };

  const toggle = () => (R.current.playing ? pause() : resume());

  const seek = (t) => {
    const v = Math.max(0, t);
    if (isYT()) ytRef.current?.seekTo?.(v, true);
    else el().currentTime = v;
    setTime(v);
  };

  const skip = (delta) => seek(getTime() + delta);

  const setVolume = (v) => {
    setVolumeState(v);
    engine.setVolume(v);
    try {
      ytRef.current?.setVolume?.(Math.round(v * 100));
    } catch {
      /* ignore */
    }
  };

  const setRate = (r) => {
    setRateState(r);
    engine.setSpeed(r);
    try {
      ytRef.current?.setPlaybackRate?.(r);
    } catch {
      /* ignore */
    }
  };

  const setRepeat = (mode) => setRepeatState(mode);

  const setSleep = (minutes) => setSleepEndsAt(minutes ? Date.now() + minutes * 60000 : null);

  // Boucle A-B : A et B en secondes, la boucle est active quand les deux sont posés.
  const setA = (t = getTime()) => setAbA(Math.max(0, t));
  const setB = (t = getTime()) => setAbB(Math.max(0, t));
  const clearAB = () => {
    setAbA(null);
    setAbB(null);
  };

  // ---- Suivi d'écoute (statistiques) ----

  const flushListen = (skipped = false) => {
    const L = listenRef.current;
    if (L.id && (L.pending > 0 || skipped)) R.current.onListen?.(L.id, L.pending, skipped);
    L.pending = 0;
  };

  const accountListen = (t) => {
    const L = listenRef.current;
    if (!L.id || L.id !== R.current.cur?.id) return;
    const delta = t - L.lastT;
    if (R.current.playing && delta > 0 && delta < 2) L.pending += delta;
    L.lastT = t;
    if (L.pending >= 5) flushListen(false);
  };

  // ---- File d'attente ----

  // Prochain titre : d'abord la file « Ensuite », puis la liste en cours.
  const nextId = () => {
    const r = R.current;
    if (r.upNext.length) return { id: r.upNext[0], up: true };
    const idx = nextIndex(r.queue, r.cur?.id, 1, { shuffle: r.shuffle, loopAll: r.repeat !== 'off' });
    return idx === null ? null : { id: r.queue[idx], up: false };
  };

  const switchTo = (id, fromUp) => {
    if (fromUp) setUpNext((l) => l.slice(1));
    playCountRef.current = 0;
    setCurrentId(id);
    R.current.onPlayed?.(id);
  };

  const next = (skipped = false) => {
    if (xfadeRef.current) return;
    flushListen(skipped);
    if (R.current.repeat === 'one' && R.current.cur) {
      seek(0);
      resume();
      return;
    }
    const n = nextId();
    if (n) switchTo(n.id, n.up);
    else {
      pauseAll();
      seek(0);
    }
  };

  const prev = () => {
    if (getTime() > 3) return seek(0);
    const r = R.current;
    const idx = nextIndex(r.queue, r.cur?.id, -1, { loopAll: true });
    if (idx !== null) {
      flushListen(false);
      switchTo(r.queue[idx], false);
    }
  };

  const addNext = (id) => {
    if (!R.current.cur) return latest.current.play?.(id);
    setUpNext((list) => [...list.filter((x) => x !== id), id]);
    R.current.notify?.('Ajouté à la file « Ensuite »');
  };

  const removeUpNext = (id) => setUpNext((list) => list.filter((x) => x !== id));
  const reorderUpNext = (from, to) => setUpNext((list) => moveUpNext(list, from, to));

  const play = (id, ids) => {
    const base = ids?.length ? ids : [id];
    const list = base.filter((x) => R.current.byId.get(x)?.type !== 'video');
    if (!list.includes(id)) list.unshift(id);
    setQueue(list);
    if (id === currentId) return resume();
    flushListen(false);
    playCountRef.current = 0;
    setCurrentId(id);
    R.current.onPlayed?.(id);
  };

  // Lecture aléatoire d'une liste (dossier, playlist...).
  const playShuffled = (ids) => {
    const playable = ids.filter((x) => R.current.byId.get(x)?.type !== 'video');
    if (!playable.length) return;
    const order = shuffled(playable);
    setShuffle(false);
    play(order[0], order);
  };

  // ---- Fondus et fondu enchaîné ----

  const startCrossfade = (n) => {
    const from = activeRef.current;
    const to = 1 - from;
    const url = R.current.srcFor(n.id);
    if (!url) return;
    const sec = R.current.settings.crossfade;
    xfadeRef.current = true;
    engine.setSrc(to, url);
    engine.setGain(to, 0);
    engine.play(to);
    engine.ramp(from, 0, sec);
    engine.ramp(to, 1, sec);
    setTimeout(() => finishCrossfade(from, to, n), sec * 1000);
  };

  const finishCrossfade = (from, to, n) => {
    engine.pause(from);
    engine.setGain(from, 1);
    flushListen(false);
    activeRef.current = to;
    xfadeRef.current = false;
    listenRef.current = { id: n.id, pending: 0, lastT: 0 };
    fadeOutRef.current = false;
    xfadeDoneRef.current = n.id;
    const d = engine.deck(to).el;
    setDuration(Number.isFinite(d.duration) ? d.duration : 0);
    setTime(d.currentTime || 0);
    switchTo(n.id, n.up);
  };

  // ---- Chargement du titre courant ----

  useEffect(() => {
    if (!current) {
      pauseAll();
      setPlaying(false);
      return;
    }
    if (xfadeDoneRef.current === current.id) {
      xfadeDoneRef.current = null;
      return;
    }
    setTime(0);
    setDuration(current.duration || 0);
    fadeOutRef.current = false;
    listenRef.current = { id: current.id, pending: 0, lastT: 0 };

    if (current.type === 'youtube') {
      engine.pause(0);
      engine.pause(1);
      loadYouTube(current);
      return;
    }

    try {
      ytRef.current?.pauseVideo?.();
    } catch {
      /* ignore */
    }
    const a = activeRef.current;
    engine.pause(1 - a);
    const url = R.current.srcFor(current.id);
    if (!url) {
      R.current.notify?.('Fichier introuvable. Réimporte-le.');
      setPlaying(false);
      return;
    }
    engine.setSrc(a, url);
    engine.setSpeed(R.current.rate);
    engine.setVolume(R.current.volume);
    const fin = R.current.settings.fadeIn;
    if (fin > 0 && engine.hasWebAudio) {
      engine.setGain(a, 0);
      engine.play(a);
      engine.ramp(a, 1, fin);
    } else {
      engine.setGain(a, 1);
      engine.play(a);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  function loadYouTube(track) {
    loadYT()
      .then((YT) => {
        const host = ytHostRef.current;
        if (!host || R.current.cur?.id !== track.id) return;
        if (ytRef.current?.loadVideoById) {
          ytRef.current.loadVideoById(track.ytId);
          return;
        }
        ytRef.current = new YT.Player(host, {
          width: '100%',
          height: '100%',
          videoId: track.ytId,
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1, autoplay: 1 },
          events: {
            onReady: (e) => {
              e.target.setVolume(Math.round(R.current.volume * 100));
              e.target.setPlaybackRate(R.current.rate);
            },
            onStateChange: (e) => {
              if (e.data === 1) setPlaying(true);
              else if (e.data === 2) setPlaying(false);
              else if (e.data === 0) latest.current.next?.(false);
            },
            onError: () => {
              R.current.notify?.('Cette vidéo YouTube ne peut pas être lue ici.');
              latest.current.next?.(true);
            },
          },
        });
      })
      .catch(() => R.current.notify?.('YouTube ne répond pas. Vérifie ta connexion.'));
  }

  // ---- Événements du moteur audio ----

  handlers.current = {
    tick(i, t) {
      if (i !== activeRef.current || isYT()) return;
      setTime(t);
      accountListen(t);
      const r = R.current;
      const cur = r.cur;
      if (!cur) return;
      if (r.abA !== null && r.abB !== null && t >= r.abB) return seek(r.abA);
      const d = el().duration;
      if (!(d > 0)) return;
      const crossOk = r.repeat !== 'one' && !(r.repeat === 'n' && playCountRef.current < r.repeatN - 1) && r.abA === null;
      if (crossOk && cur.type === 'audio' && shouldCrossfade({ time: t, duration: d, crossfadeSec: r.settings.crossfade, busy: xfadeRef.current })) {
        const n = nextId();
        if (n && r.byId.get(n.id)?.type === 'audio') return startCrossfade(n);
      }
      if (!r.settings.crossfade && shouldFadeOut({ time: t, duration: d, fadeOutSec: r.settings.fadeOut, done: fadeOutRef.current })) {
        fadeOutRef.current = true;
        engine.ramp(activeRef.current, 0, r.settings.fadeOut);
      }
    },
    ended(i) {
      if (i !== activeRef.current || isYT()) return;
      flushListen(false);
      const r = R.current;
      if (r.repeat === 'one') return (seek(0), resume());
      if (r.repeat === 'n' && playCountRef.current < r.repeatN - 1) {
        playCountRef.current += 1;
        return (seek(0), resume());
      }
      next(false);
    },
    duration(i, d) {
      if (i !== activeRef.current || isYT()) return;
      if (!(d > 0)) return;
      setDuration(d);
      const cur = R.current.cur;
      if (cur && !cur.duration) R.current.onMeta?.(cur.id, d);
    },
    play(i) {
      if (i === activeRef.current) setPlaying(true);
    },
    pause(i) {
      if (i === activeRef.current) setPlaying(false);
    },
  };

  useEffect(() => {
    const offs = [
      engine.on('time', (i, t) => handlers.current.tick?.(i, t)),
      engine.on('ended', (i) => handlers.current.ended?.(i)),
      engine.on('duration', (i, d) => handlers.current.duration?.(i, d)),
      engine.on('play', (i) => handlers.current.play?.(i)),
      engine.on('pause', (i) => handlers.current.pause?.(i)),
    ];
    return () => offs.forEach((off) => off());
  }, [engine]);

  // Position YouTube (pas d'événement continu côté iframe).
  useEffect(() => {
    if (!playing || current?.type !== 'youtube') return;
    const id = setInterval(() => {
      const p = ytRef.current;
      if (!p?.getCurrentTime) return;
      const d = p.getDuration() || 0;
      const t = p.getCurrentTime();
      setTime(t);
      accountListen(t);
      if (d > 0) {
        setDuration(d);
        if (!current.duration) R.current.onMeta?.(current.id, d);
      }
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, current?.type]);

  // Boucle A-B sur YouTube (la boucle audio est dans handlers.tick).
  useEffect(() => {
    if (!isYT() || abA === null || abB === null || time < abB) return;
    seek(abA);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time, abA, abB]);

  // Répétition N fois : le compteur avance à chaque lecture complète.
  useEffect(() => {
    if (repeat !== 'n') playCountRef.current = 0;
  }, [repeat]);

  useEffect(() => {
    if (!sleepEndsAt) return;
    const t = setTimeout(() => {
      pauseAll();
      setSleepEndsAt(null);
      R.current.notify?.('Veille : la musique s’arrête.');
    }, Math.max(0, sleepEndsAt - Date.now()));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleepEndsAt]);

  // Commandes système (écran verrouillé, écouteurs, montre).
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined;
    if (!ms || !current) return;
    try {
      ms.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artists,
        album: current.album || '',
        artwork: current.coverUrl ? [{ src: current.coverUrl, sizes: '480x360' }] : [],
      });
    } catch {
      /* pas de MediaMetadata */
    }
    const bind = (name, fn) => {
      try {
        ms.setActionHandler(name, fn);
      } catch {
        /* non supporté */
      }
    };
    bind('play', () => latest.current.resume());
    bind('pause', () => latest.current.pause());
    bind('seekforward', () => latest.current.skip(SKIP));
    bind('seekbackward', () => latest.current.skip(-SKIP));
    bind('previoustrack', () => latest.current.prev());
    bind('nexttrack', () => latest.current.next(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  useEffect(() => {
    if (navigator.mediaSession) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }, [playing]);

  latest.current = { next, prev, skip, resume, pause, toggle, play };

  return {
    engine,
    ytHostRef,
    current,
    currentId,
    queue,
    upNext,
    playing,
    time,
    duration,
    volume,
    rate,
    repeat,
    repeatN,
    shuffle,
    sleepEndsAt,
    abA,
    abB,
    play,
    playShuffled,
    toggle,
    resume,
    pause,
    seek,
    skip,
    next,
    prev,
    addNext,
    removeUpNext,
    reorderUpNext,
    setUpNextList: setUpNext,
    setVolume,
    setRate,
    setRepeat,
    setRepeatN,
    setShuffle,
    setSleep,
    setA,
    setB,
    clearAB,
    levels: (buf) => engine.levels(buf),
    binCount: engine.binCount,
    stop: pauseAll,
  };
}
