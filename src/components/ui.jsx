import { useEffect, useRef, useState } from 'react';
import { ICONS } from '../lib/icons.js';
import { hueFor } from '../lib/core.js';

export function Glyph({ name, size = 22, className = '' }) {
  return (
    <svg
      className={`glyph ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: ICONS[name] ?? ICONS.music }}
    />
  );
}

// Expression de Mélo selon la musique : joyeux, excité, concentré, détendu, endormi.
export const EXPRESSIONS = {
  idle: 'idle',
  playing: 'playing',
  excited: 'excited',
  focus: 'focus',
  chill: 'chill',
  sleepy: 'sleepy',
};

// Mélo : la note vivante. Elle s'étire, s'écrase et change d'expression selon l'ambiance.
export function Mascot({ mood = 'idle', size = 120, expression }) {
  const expr = expression ?? (mood === 'playing' ? 'playing' : 'idle');
  const isPlaying = mood === 'playing' || expr === 'playing' || expr === 'excited';
  const eyes = (() => {
    switch (expr) {
      case 'sleepy':
        return (
          <g className="mascot-eyes" fill="none" stroke="#0B0716" strokeWidth="3.5" strokeLinecap="round">
            <path d="M37 58q8 6 16 0" />
            <path d="M67 58q8 6 16 0" />
          </g>
        );
      case 'focus':
        return (
          <g className="mascot-eyes">
            <rect x="37" y="54" width="16" height="5" rx="2.5" fill="#0B0716" />
            <rect x="67" y="54" width="16" height="5" rx="2.5" fill="#0B0716" />
          </g>
        );
      case 'chill':
        return (
          <g className="mascot-eyes">
            <circle cx="45" cy="56" r="8" fill="#fff" />
            <circle cx="75" cy="56" r="8" fill="#fff" />
            <path d="M36 50q9-5 18 0v-1q-9-5-18 0zM66 50q9-5 18 0v-1q-9-5-18 0z" fill="#FFE14D" />
            <circle className="pupil" cx="47" cy="59" r="4" fill="#0B0716" />
            <circle className="pupil" cx="77" cy="59" r="4" fill="#0B0716" />
          </g>
        );
      case 'excited':
        return (
          <g className="mascot-eyes">
            <circle cx="45" cy="56" r="10" fill="#fff" />
            <circle cx="75" cy="56" r="10" fill="#fff" />
            <circle className="pupil" cx="46" cy="57" r="5" fill="#0B0716" />
            <circle className="pupil" cx="76" cy="57" r="5" fill="#0B0716" />
            <path d="M99 30l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#FFE14D" />
          </g>
        );
      default:
        return (
          <g className="mascot-eyes">
            <circle cx="45" cy="56" r="8" fill="#fff" />
            <circle cx="75" cy="56" r="8" fill="#fff" />
            <circle className="pupil" cx="47" cy="58" r="4" fill="#0B0716" />
            <circle className="pupil" cx="77" cy="58" r="4" fill="#0B0716" />
          </g>
        );
    }
  })();
  const mouth = (() => {
    switch (expr) {
      case 'sleepy':
        return <ellipse cx="60" cy="78" rx="4" ry="5" fill="#0B0716" />;
      case 'focus':
        return <path d="M53 78h14" stroke="#0B0716" strokeWidth="4" strokeLinecap="round" />;
      case 'chill':
        return <path d="M50 76q10 8 20 0" fill="none" stroke="#0B0716" strokeWidth="4" strokeLinecap="round" />;
      case 'excited':
        return <path d="M46 72q14 24 28 0z" fill="#0B0716" stroke="#0B0716" strokeWidth="3" strokeLinejoin="round" />;
      default:
        return isPlaying ? (
          <path d="M49 74 Q60 94 71 74 Z" fill="#0B0716" stroke="#0B0716" strokeWidth="3" strokeLinejoin="round" />
        ) : (
          <path d="M51 77 Q60 85 69 77" fill="none" stroke="#0B0716" strokeWidth="4" strokeLinecap="round" />
        );
    }
  })();
  return (
    <svg className={`mascot is-${expr}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="mel-g" cx="35%" cy="28%" r="75%">
          <stop offset="0" stopColor="#fff6c2" />
          <stop offset="0.45" stopColor="#FFE14D" />
          <stop offset="1" stopColor="#ff9f3d" />
        </radialGradient>
      </defs>
      <ellipse className="mascot-shadow" cx="60" cy="108" rx="28" ry="4.5" />
      <g className="mascot-body">
        <path className="mascot-fill" fill="url(#mel-g)" d="M60 12c25 0 40 17 40 42 0 16-5 27-13 37-8 10-16 19-27 19s-19-9-27-19c-8-10-13-21-13-37 0-25 15-42 40-42z" />
        <ellipse cx="42" cy="32" rx="9" ry="5" fill="#fff" opacity=".55" transform="rotate(-25 42 32)" />
        {eyes}
        <circle cx="33" cy="72" r="6" fill="#FF4FD8" opacity=".6" />
        <circle cx="87" cy="72" r="6" fill="#FF4FD8" opacity=".6" />
        {mouth}
      </g>
      <g className="waves" fill="none" stroke="#00E5FF" strokeWidth="4" strokeLinecap="round">
        <path d="M106 44 q6 10 0 20" />
        <path d="M113 38 q10 16 0 32" opacity=".6" />
      </g>
    </svg>
  );
}

export function Eq({ on }) {
  return (
    <span className="eq" data-on={on ? 'true' : 'false'} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

// Bouton cœur : rebond « squash & stretch » et éclat en losange à l'activation.
export function Heart({ on, onToggle, size = 20, label = 'Favori' }) {
  return (
    <button
      type="button"
      className={`heart${on ? ' is-on' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={on}
      aria-label={on ? `Retirer des favoris (${label})` : `Ajouter aux favoris (${label})`}
    >
      <Glyph name={on ? 'heartFill' : 'heart'} size={size} />
      {on && (
        <span className="gems" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
    </button>
  );
}

// Pochette : image de la banque, sinon dégradé coloré avec une icône selon le type.
export function Cover({ track, url, size = 'md', spin = false }) {
  const glyph = track.type === 'video' ? 'film' : track.type === 'youtube' ? 'youtube' : 'music';
  const iconSize = { sm: 20, md: 30, lg: 48, xl: 72 }[size] ?? 28;
  return (
    <span className={`cover cover--${size}${spin ? ' is-spinning' : ''}`}>
      {url ? (
        <img src={url} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className="cover-blank" style={{ '--c': hueFor(track.id) }}>
          <Glyph name={glyph} size={iconSize} />
        </span>
      )}
      <span className="cover-sheen" aria-hidden="true" />
    </span>
  );
}

export function Sheet({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="backdrop"
      data-modal="open"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="ico-btn" onClick={onClose} aria-label="Fermer">
            <Glyph name="close" />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, onBack, actions, color }) {
  return (
    <header className="page-head" style={color ? { '--c': color } : undefined}>
      {onBack && (
        <button type="button" className="ico-btn" onClick={onBack} aria-label="Retour">
          <Glyph name="back" />
        </button>
      )}
      <div className="page-head-text">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function Empty({ title, text, children, mascot = true, small = false }) {
  return (
    <div className={`empty${small ? ' is-small' : ''}`}>
      {mascot && !small && <Mascot size={120} />}
      {title && <h2>{title}</h2>}
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

// Liste réordonnable : poignée (glisser) + boutons haut/bas (accessibilité).
export function SortableList({ items, getKey, render, onMove, className = 'track-list' }) {
  const rowRefs = useRef([]);
  const [drag, setDrag] = useState(null); // { index, dy, target }
  const dragRef = useRef(null);
  const update = (d) => {
    dragRef.current = d;
    setDrag(d);
  };

  const startDrag = (e, index) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const startY = e.clientY;
    update({ index, dy: 0, target: index });

    const move = (ev) => {
      const dy = ev.clientY - startY;
      const rows = rowRefs.current.filter(Boolean);
      const el = rows[index];
      const centerDragged = el ? el.getBoundingClientRect().top + el.offsetHeight / 2 + dy : 0;
      let target = index;
      let best = Infinity;
      rows.forEach((r, i) => {
        const c = r.getBoundingClientRect().top + r.offsetHeight / 2;
        const d = Math.abs(c - centerDragged);
        if (d < best) {
          best = d;
          target = i;
        }
      });
      update({ index, dy, target });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const d = dragRef.current;
      update(null);
      if (d && d.target !== d.index) onMove(d.index, d.target);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  return (
    <ol className={`${className} is-sortable`}>
      {items.map((item, i) => {
        const shift =
          drag && drag.index !== i
            ? drag.index < i && drag.target >= i
              ? -(rowRefs.current[drag.index]?.offsetHeight ?? 60) - 8
              : drag.index > i && drag.target <= i
                ? (rowRefs.current[drag.index]?.offsetHeight ?? 60) + 8
                : 0
            : 0;
        const isDragged = drag && drag.index === i;
        return (
          <li
            key={getKey(item)}
            ref={(el) => (rowRefs.current[i] = el)}
            className={`sort-row${isDragged ? ' is-dragging' : ''}`}
            style={{
              transform: isDragged ? `translate3d(0, ${drag.dy}px, 0) scale(1.02)` : `translate3d(0, ${shift}px, 0)`,
            }}
          >
            <button
              type="button"
              className="sort-handle"
              onPointerDown={(e) => startDrag(e, i)}
              aria-label="Glisser pour réordonner"
            >
              <Glyph name="grip" size={18} />
            </button>
            <div className="sort-content">{render(item, i)}</div>
            <div className="sort-arrows">
              <button type="button" className="ico-btn sm" disabled={i === 0} onClick={() => onMove(i, i - 1)} aria-label="Monter">
                <Glyph name="up" size={16} />
              </button>
              <button
                type="button"
                className="ico-btn sm"
                disabled={i === items.length - 1}
                onClick={() => onMove(i, i + 1)}
                aria-label="Descendre"
              >
                <Glyph name="down" size={16} />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Ligne qui se glisse : à droite = favori, à gauche = « joué ensuite ».
export function SwipeRow({ onRight, onLeft, children, className = '', style }) {
  const [dx, setDx] = useState(0);
  const [anim, setAnim] = useState(null);
  const start = useRef(null);
  const moved = useRef(false);

  const onDown = (e) => {
    if (e.target.closest('button, input, a')) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, active: false };
    setAnim(null);
  };

  const onMoveP = (e) => {
    const s = start.current;
    if (!s) return;
    const ddx = e.clientX - s.x;
    const ddy = e.clientY - s.y;
    if (!s.active) {
      if (Math.abs(ddx) < 10 || Math.abs(ddy) > Math.abs(ddx)) return;
      s.active = true;
      moved.current = true;
      e.currentTarget.setPointerCapture?.(s.id);
    }
    setDx(Math.max(-140, Math.min(140, ddx)));
  };

  const onUp = () => {
    const s = start.current;
    start.current = null;
    if (!s || !s.active) return;
    if (dx > 90 && onRight) {
      setAnim('right');
      onRight();
    } else if (dx < -90 && onLeft) {
      setAnim('left');
      onLeft();
    } else setAnim('back');
    setDx(0);
    setTimeout(() => {
      moved.current = false;
      setAnim(null);
    }, 300);
  };

  return (
    <div className={`swipe ${className}`} style={style}>
      <div className="swipe-bg swipe-bg--right" aria-hidden="true">
        <Glyph name="heartFill" size={22} /> Favori
      </div>
      <div className="swipe-bg swipe-bg--left" aria-hidden="true">
        Ensuite <Glyph name="queue" size={22} />
      </div>
      <div
        className={`swipe-body${anim ? ` anim-${anim}` : ''}`}
        style={{ transform: `translate3d(${dx}px, 0, 0)` }}
        onPointerDown={onDown}
        onPointerMove={onMoveP}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClickCapture={(e) => {
          if (moved.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
