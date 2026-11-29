import { useCallback, useEffect, useRef, useState } from 'react';
import TrackRow from './TrackRow';

const PAGE = 40;

// Liste de titres : rendu progressif + réordonnancement tactile (poignée ⇅).
export default function TrackList({
  tracks,
  currentId,
  playing,
  selecting,
  selected,
  onRowClick,
  onMore,
  reorderable = false,
  onReorder,
}) {
  const [limit, setLimit] = useState(PAGE);
  const [dropAt, setDropAt] = useState(-1);
  const listRef = useRef(null);
  const sentinel = useRef(null);
  const drag = useRef(null);
  const latest = useRef({});
  latest.current = { onReorder };

  // Nouvelle liste : on repart de la première page
  useEffect(() => setLimit(PAGE), [tracks]);

  // Lignes ajoutées au fil du défilement (évite de monter des milliers de nœuds d'un coup)
  useEffect(() => {
    if (limit >= tracks.length || !sentinel.current) return;
    const io = new IntersectionObserver(
      (entries) => entries[0].isIntersecting && setLimit((l) => l + PAGE),
      { rootMargin: '600px' }
    );
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [limit, tracks.length]);

  // Poignée : on commence à glisser. Le pointeur est capturé, donc le geste suit le doigt.
  const onHandleDown = useCallback((e, index) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const el = e.currentTarget.closest('li');
    drag.current = { from: index, to: index, startY: e.clientY, el };
    el.classList.add('dragging');
  }, []);

  // Déplacement : la ligne suit le doigt (transform), l'emplacement cible est calculé à partir des centres
  const onHandleMove = useCallback((e) => {
    const d = drag.current;
    if (!d) return;
    d.el.style.transform = `translate3d(0, ${e.clientY - d.startY}px, 0)`;

    const others = [...listRef.current.querySelectorAll('li.trk')].filter((li) => li !== d.el);
    const to = others.filter((li) => {
      const r = li.getBoundingClientRect();
      return (r.top + r.bottom) / 2 < e.clientY;
    }).length;
    if (to !== d.to) {
      d.to = to;
      setDropAt(to);
    }

    // Défilement automatique près des bords de l'écran
    const box = listRef.current.closest('.content');
    if (box) {
      if (e.clientY < 120) box.scrollBy(0, -12);
      else if (e.clientY > window.innerHeight - 180) box.scrollBy(0, 12);
    }
  }, []);

  const onHandleUp = useCallback(() => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    d.el.style.transform = '';
    d.el.classList.remove('dragging');
    setDropAt(-1);
    if (d.to !== d.from) latest.current.onReorder?.(d.from, d.to);
  }, []);

  const shown = tracks.slice(0, limit);

  return (
    <>
      <ul className="list" ref={listRef}>
        {shown.map((t, i) => (
          <TrackRow
            key={t.id}
            track={t}
            index={i}
            isCur={t.id === currentId}
            curPlaying={t.id === currentId && playing}
            isSel={selected.has(t.id)}
            selecting={selecting}
            reorderable={reorderable}
            dropHere={dropAt === i}
            onRowClick={onRowClick}
            onMore={onMore}
            onHandleDown={onHandleDown}
            onHandleMove={onHandleMove}
            onHandleUp={onHandleUp}
          />
        ))}
      </ul>
      {limit < tracks.length && <div ref={sentinel} className="list-sentinel" aria-hidden="true" />}
    </>
  );
}
