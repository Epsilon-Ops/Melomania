import { useEffect, useMemo, useRef, useState } from 'react';

// Formats de recadrage. r = rapport largeur / hauteur ; null = libre.
export const ASPECTS = [
  { id: 'free', label: 'Libre', r: null },
  { id: 'square', label: 'Carré 1:1', r: 1 },
  { id: '4:3', label: '4:3', r: 4 / 3 },
  { id: '3:4', label: '3:4', r: 3 / 4 },
  { id: '16:9', label: '16:9', r: 16 / 9 },
  { id: '9:16', label: '9:16', r: 9 / 16 },
];

const STAGE_H = 360;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Recadrage : l'image glisse sous un cadre fixe, zoom et format au choix.
// Le cadre reste toujours entièrement couvert par l'image.
export default function CoverCropper({ source, onCancel, onDone }) {
  const stageRef = useRef(null);
  const drag = useRef(null);
  const [img, setImg] = useState(null);
  const [stageW, setStageW] = useState(320);
  const [aspect, setAspect] = useState('square');
  const [zoom, setZoom] = useState(1);
  const [free, setFree] = useState({ w: 0.8, h: 0.8 });
  const [off, setOff] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const url = URL.createObjectURL(source);
    const im = new Image();
    im.onload = () => setImg(im);
    im.src = url;
    return () => URL.revokeObjectURL(url);
  }, [source]);

  useEffect(() => {
    const measure = () => setStageW(stageRef.current?.clientWidth || 320);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Dimensions du cadre dans la zone d'aperçu
  const frame = useMemo(() => {
    const maxW = stageW * 0.86;
    const maxH = STAGE_H * 0.86;
    if (aspect === 'free') return { w: maxW * free.w, h: maxH * free.h };
    const r = ASPECTS.find((a) => a.id === aspect).r;
    let w = maxW;
    let h = w / r;
    if (h > maxH) {
      h = maxH;
      w = h * r;
    }
    return { w, h };
  }, [aspect, free, stageW]);

  // Échelle : le cadre est toujours couvert, zoom par-dessus
  const base = img ? Math.max(frame.w / img.naturalWidth, frame.h / img.naturalHeight) : 1;
  const s = base * zoom;
  const iw = img ? img.naturalWidth * s : 0;
  const ih = img ? img.naturalHeight * s : 0;
  const maxX = Math.max(0, (iw - frame.w) / 2);
  const maxY = Math.max(0, (ih - frame.h) / 2);
  const ox = clamp(off.x, -maxX, maxX);
  const oy = clamp(off.y, -maxY, maxY);

  const imgLeft = stageW / 2 - iw / 2 + ox;
  const imgTop = STAGE_H / 2 - ih / 2 + oy;
  const frameLeft = (stageW - frame.w) / 2;
  const frameTop = (STAGE_H - frame.h) / 2;

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX - ox, y: e.clientY - oy };
  };
  const move = (e) => {
    if (drag.current) setOff({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
  };
  const up = () => {
    drag.current = null;
  };

  // Découpe réelle dans l'image d'origine, exportée en JPEG (1200 px max)
  const apply = () => {
    if (!img) return;
    const sx = (frameLeft - imgLeft) / s;
    const sy = (frameTop - imgTop) / s;
    const sw = frame.w / s;
    const sh = frame.h / s;
    const k = Math.min(1, 1200 / Math.max(sw, sh));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(sw * k));
    c.height = Math.max(1, Math.round(sh * k));
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    c.toBlob((b) => b && onDone(b), 'image/jpeg', 0.9);
  };

  return (
    <div className="crop" role="dialog" aria-label="Recadrer la pochette">
      <h3 className="crop-title">Recadrer la pochette</h3>

      <div
        className="crop-stage"
        ref={stageRef}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {img && <img src={img.src} alt="" style={{ left: imgLeft, top: imgTop, width: iw, height: ih }} draggable={false} />}
        <div className="crop-frame" style={{ left: frameLeft, top: frameTop, width: frame.w, height: frame.h }} />
      </div>

      <div className="crop-aspects" role="radiogroup" aria-label="Format">
        {ASPECTS.map((a) => (
          <button key={a.id} role="radio" aria-checked={aspect === a.id} className={aspect === a.id ? 'on' : ''} onClick={() => setAspect(a.id)}>
            {a.label}
          </button>
        ))}
      </div>

      <div className="crop-row">
        <label>Zoom</label>
        <input type="range" min="1" max="4" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
      </div>
      {aspect === 'free' && (
        <>
          <div className="crop-row">
            <label>Largeur</label>
            <input type="range" min="0.2" max="1" step="0.01" value={free.w} onChange={(e) => setFree((f) => ({ ...f, w: Number(e.target.value) }))} />
          </div>
          <div className="crop-row">
            <label>Hauteur</label>
            <input type="range" min="0.2" max="1" step="0.01" value={free.h} onChange={(e) => setFree((f) => ({ ...f, h: Number(e.target.value) }))} />
          </div>
        </>
      )}

      <div className="crop-btns">
        <button className="btn alt" onClick={onCancel}>
          Annuler
        </button>
        <button className="btn" onClick={apply} disabled={!img}>
          Appliquer
        </button>
      </div>
    </div>
  );
}
