import { useEffect, useRef } from 'react';
import { getAnalyser } from '../lib/audioGraph';

const BARS = 40;

// Visualiseur : 40 barres sur le spectre réel du titre, ~30 images/s pour économiser le GPU.
// Ne tourne que pendant la lecture.
export default function Visualizer({ playing }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas.getContext('2d');
    const data = new Uint8Array(128);
    let raf = 0;
    let last = 0;

    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener('resize', size);

    const draw = (t) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 33) return;
      last = t;
      const a = getAnalyser();
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      g.clearRect(0, 0, w, h);
      if (a) a.getByteFrequencyData(data);
      const bw = w / BARS;
      for (let i = 0; i < BARS; i++) {
        const v = a ? data[Math.floor(i * 2.4)] / 255 : 0.05;
        const bh = Math.max(4, v * h);
        g.fillStyle = `hsla(${190 + i * 4}, 95%, ${60 + v * 15}%, ${0.45 + v * 0.55})`;
        g.fillRect(i * bw + 2, h - bh, bw - 4, bh);
      }
    };

    if (playing) raf = requestAnimationFrame(draw);
    else g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
    };
  }, [playing]);

  return <canvas ref={ref} className="viz" aria-hidden="true" />;
}
