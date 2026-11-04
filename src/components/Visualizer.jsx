import { useEffect, useRef } from 'react';

// Visualisation audio-réactive (barres ou onde) lue depuis l'analyseur du moteur audio.
// Hors Web Audio, une animation douce est dessinée à la place.
export default function Visualizer({ pb, style = 'bars', active }) {
  const canvasRef = useRef(null);
  const bufRef = useRef(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    if (style === 'off') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx2d = canvas.getContext('2d');
    let raf = 0;
    let t = 0;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);

    const draw = () => {
      raf = requestAnimationFrame(draw);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx2d.clearRect(0, 0, w, h);
      t += 0.04;
      if (!bufRef.current && pb.binCount) bufRef.current = new Uint8Array(pb.binCount);
      const data = bufRef.current ? pb.levels(bufRef.current) : null;
      const bins = 48;
      const grad = ctx2d.createLinearGradient(0, h, w, 0);
      grad.addColorStop(0, '#FF4FD8');
      grad.addColorStop(0.5, '#00E5FF');
      grad.addColorStop(1, '#FFE14D');
      ctx2d.fillStyle = grad;
      ctx2d.strokeStyle = grad;

      const amp = (i) => {
        if (data && activeRef.current) return data[Math.floor((i / bins) * data.length * 0.6)] / 255;
        return 0.12 + 0.1 * Math.sin(t + i * 0.4);
      };

      if (style === 'wave') {
        ctx2d.lineWidth = 2.5;
        ctx2d.beginPath();
        for (let i = 0; i <= bins; i++) {
          const x = (i / bins) * w;
          const y = h / 2 + (amp(i) - 0.3) * h * 0.8 * Math.sin((i / bins) * Math.PI * 2 + t);
          if (i === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
        ctx2d.stroke();
      } else {
        const bw = w / bins;
        for (let i = 0; i < bins; i++) {
          const v = Math.max(0.04, amp(i));
          const bh = v * h;
          const r = Math.min(bw * 0.35, 6);
          const x = i * bw + bw * 0.2;
          const y = h - bh;
          ctx2d.beginPath();
          ctx2d.roundRect?.(x, y, bw * 0.6, bh, r);
          ctx2d.fill();
        }
      }
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [pb, style]);

  if (style === 'off') return null;
  return <canvas ref={canvasRef} className={`visualizer visualizer--${style}`} aria-hidden="true" />;
}
