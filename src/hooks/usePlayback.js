import { useEffect, useRef, useState } from 'react';
import { loadYT } from '../lib/youtube.js';
import { SKIP } from '../lib/core.js';

// Moteur unique de l'app. L'élément <audio> et le lecteur YouTube vivent au niveau
// de App : la lecture continue quand on change d'écran.
export function usePlayback({ byId, srcFor, notify, onPlayed, onMeta }) {
  const audioRef = useRef(null);
  const ytHostRef = useRef(null);
  const ytRef = useRef(null);
  const latest = useRef({});

  const [currentId, setCurrentId] = useState(null);
  const [queue, setQueue] = useState([]);
  const [upNext, setUpNext] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.9);
  const [rate, setRateState] = useState(1);
  const [repeat, setRepeat] = useState('all');
  const [shuffle, setShuffle] = useState(false);
  const [sleepEndsAt, setSleepEndsAt] = useState(null);

  const current = currentId ? byId.get(currentId) ?? null : null;

  const refs = {
    cur: useRef(null),
    queue: useRef(queue),
    upNext: useRef(upNext),
    repeat: useRef(repeat),
    shuffle: useRef(shuffle),
    volume: useRef(volume),
    rate: useRef(rate),
    notify: useRef(notify),
    onPlayed: useRef(onPlayed),
    onMeta: useRef(onMeta),
    playing: useRef(playing),
  };
  refs.cur.current = current;
  refs.queue.current = queue;
  refs.upNext.current = upNext;
  refs.repeat.current = repeat;
  refs.shuffle.current = shuffle;
  refs.volume.current = volume;
  refs.rate.current = rate;
  refs.notify.current = notify;
  refs.onPlayed.current = onPlayed;
  refs.onMeta.current = onMeta;
  refs.playing.current = playing;

  const getTime = () => {
    const c = refs.cur.current;
    if (!c) return 0;
    if (c.type === 'youtube') return ytRef.current?.getCurrentTime?.() ?? 0;
    return audioRef.current?.currentTime ?? 0;
  };

  const resume = () => {
    const c = refs.cur.current;
    if (!c) return;
    if (c.type === 'youtube') ytRef.current?.playVideo?.();
    else audioRef.current?.play().catch(() => {});
  };

  const pause = () => {
    const c = refs.cur.current;
    if (!c) return;
    if (c.type === 'youtube') ytRef.current?.pauseVideo?.();
    else audioRef.current?.pause();
  };

  const pauseAll = () => {
    audioRef.current?.pause();
    try {
      ytRef.current?.pauseVideo?.();
    } catch {
      /* lecteur YouTube pas prêt */
    }
  };

  const toggle = () => (refs.playing.current ? pause() : resume());

  const seek = (t) => {
    const c = refs.cur.current;
    if (!c) return;
    const v = Math.max(0, t);
    if (c.type === 'youtube') ytRef.current?.seekTo?.(v, true);
    else if (audioRef.current) audioRef.current.currentTime = v;
    setTime(v);
  };

  const skip = (delta) => seek(getTime() + delta);

  const setVolume = (v) => {
    setVolumeState(v);
    if (audioRef.current) audioRef.current.volume = v;
    try {
      ytRef.current?.setVolume?.(Math.round(v * 100));
    } catch {
      /* ignore */
    }
  };

  const setRate = (r) => {
    setRateState(r);
    if (audioRef.current) audioRef.current.playbackRate = r;
    try {
      ytRef.current?.setPlaybackRate?.(r);
    } catch {
      /* ignore */
    }
  };

  const setSleep = (minutes) => setSleepEndsAt(minutes ? Date.now() + minutes * 60000 : null);

  // « Lire ensuite » : place un titre en tête de la file d'attente manuelle.
  const addNext = (id) => {
    if (!refs.cur.current) {
      latest.current.play(id);
      return;
    }
    setUpNext((list) => [id, ...list.filter((x) => x !== id)]);
    refs.notify.current('Joué ensuite');
  };

  const removeUpNext = (id) => setUpNext((list) => list.filter((x) => x !== id));

  const pickNext = (dir) => {
    const list = refs.queue.current;
    if (!list.length) return null;
    const i = list.indexOf(refs.cur.current?.id);
    if (refs.shuffle.current && list.length > 1) {
      let j;
      do {
        j = Math.floor(Math.random() * list.length);
      } while (j === i);
      return list[j];
    }
    let k = i + dir;
    if (k < 0) k = list.length - 1;
    if (k >= list.length) {
      if (refs.repeat.current === 'off') return null;
      k = 0;
    }
    return list[k];
  };

  const next = () => {
    if (refs.repeat.current === 'one' && refs.cur.current && !refs.upNext.current.length) {
      seek(0);
      resume();
      return;
    }
    if (refs.upNext.current.length) {
      const [first, ...rest] = refs.upNext.current;
      setUpNext(rest);
      setCurrentId(first);
      refs.onPlayed.current?.(first);
      return;
    }
    const id = pickNext(1);
    if (id) {
      setCurrentId(id);
      refs.onPlayed.current?.(id);
    } else {
      pauseAll();
      seek(0);
    }
  };

  const prev = () => {
    if (getTime() > 3) {
      seek(0);
      return;
    }
    const id = pickNext(-1);
    if (id) {
      setCurrentId(id);
      refs.onPlayed.current?.(id);
    }
  };

  // Lance un titre. `ids` = la liste dans laquelle naviguer (dossier, playlist, recherche...).
  const play = (id, ids) => {
    const base = ids?.length ? ids : [id];
    const list = base.filter((x) => byId.get(x)?.type !== 'video');
    if (!list.includes(id)) list.unshift(id);
    setQueue(list);
    if (id === currentId) {
      resume();
      return;
    }
    setCurrentId(id);
    refs.onPlayed.current?.(id);
  };

  // Charge le média quand le titre courant change.
  useEffect(() => {
    const a = audioRef.current;
    if (!current) {
      pauseAll();
      setPlaying(false);
      return;
    }
    setTime(0);
    setDuration(current.duration || 0);

    if (current.type === 'youtube') {
      a?.pause();
      loadYT()
        .then((YT) => {
          const host = ytHostRef.current;
          if (!host || refs.cur.current?.id !== current.id) return;
          if (ytRef.current?.loadVideoById) {
            ytRef.current.loadVideoById(current.ytId);
            return;
          }
          ytRef.current = new YT.Player(host, {
            width: '100%',
            height: '100%',
            videoId: current.ytId,
            playerVars: { playsinline: 1, rel: 0, modestbranding: 1, autoplay: 1 },
            events: {
              onReady: (e) => {
                e.target.setVolume(Math.round(refs.volume.current * 100));
                e.target.setPlaybackRate(refs.rate.current);
              },
              onStateChange: (e) => {
                if (e.data === 1) setPlaying(true);
                else if (e.data === 2) setPlaying(false);
                else if (e.data === 0) latest.current.next?.();
              },
              onError: () => {
                refs.notify.current('Cette vidéo YouTube ne peut pas être lue ici.');
                latest.current.next?.();
              },
            },
          });
        })
        .catch(() => refs.notify.current('YouTube ne répond pas. Vérifie ta connexion.'));
    } else {
      try {
        ytRef.current?.pauseVideo?.();
      } catch {
        /* ignore */
      }
      const url = srcFor(current.id);
      if (!a || !url) {
        refs.notify.current('Fichier introuvable. Réimporte-le.');
        setPlaying(false);
        return;
      }
      a.src = url;
      a.playbackRate = refs.rate.current;
      a.volume = refs.volume.current;
      a.play().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  // Suivi de la position pour YouTube (pas d'événement continu côté iframe).
  useEffect(() => {
    if (!playing || current?.type !== 'youtube') return;
    const id = setInterval(() => {
      const p = ytRef.current;
      if (!p?.getCurrentTime) return;
      const d = p.getDuration() || 0;
      setTime(p.getCurrentTime());
      if (d > 0) {
        setDuration(d);
        if (!current.duration) refs.onMeta.current?.(current.id, d);
      }
    }, 500);
    return () => clearInterval(id);
  }, [playing, current?.type]);

  useEffect(() => {
    if (!sleepEndsAt) return;
    const t = setTimeout(() => {
      pauseAll();
      setSleepEndsAt(null);
      refs.notify.current('Veille : la musique s’arrête.');
    }, Math.max(0, sleepEndsAt - Date.now()));
    return () => clearTimeout(t);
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
    bind('nexttrack', () => latest.current.next());
  }, [current?.id]);

  useEffect(() => {
    if (navigator.mediaSession) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }, [playing]);

  latest.current = { next, prev, skip, resume, pause, toggle, play };

  const audioEvents = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onTimeUpdate: (e) => setTime(e.currentTarget.currentTime),
    onDurationChange: (e) => {
      const d = Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0;
      setDuration(d);
      if (d > 0 && refs.cur.current && !refs.cur.current.duration) refs.onMeta.current?.(refs.cur.current.id, d);
    },
    onEnded: () => latest.current.next?.(),
  };

  return {
    audioRef,
    ytHostRef,
    audioEvents,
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
    shuffle,
    sleepEndsAt,
    play,
    toggle,
    resume,
    pause,
    seek,
    skip,
    next,
    prev,
    addNext,
    removeUpNext,
    setVolume,
    setRate,
    setRepeat,
    setShuffle,
    setSleep,
    stop: pauseAll,
  };
}
