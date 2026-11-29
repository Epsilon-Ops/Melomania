import { useMemo } from 'react';
import { hueOf } from '../lib/format';

// Une seule URL par pochette (WeakMap) : pas de révocation prématurée, pas de re-création à chaque rendu
const urls = new WeakMap();
const urlFor = (blob) => {
  let u = urls.get(blob);
  if (!u) {
    u = URL.createObjectURL(blob);
    urls.set(blob, u);
  }
  return u;
};

export default function Artwork({ blob, seed = '', size = 48, radius = 14, className = '' }) {
  const src = useMemo(() => (blob ? urlFor(blob) : null), [blob]);
  const style = { width: size, height: size, borderRadius: radius };

  if (src) {
    return <img className={`art ${className}`} src={src} alt="" style={style} loading="lazy" decoding="async" />;
  }
  return (
    <div className={`art art-empty ${className}`} style={{ ...style, '--h': hueOf(seed) }} aria-hidden="true">
      ◆
    </div>
  );
}
