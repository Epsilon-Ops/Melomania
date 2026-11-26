import { useEffect, useState } from 'react';
import { hueOf } from '../lib/format';

export default function Artwork({ blob, seed = '', size = 44, radius = 8 }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  const base = { width: size, height: size, borderRadius: radius, flex: 'none' };

  if (url) {
    return <img src={url} alt="" style={{ ...base, objectFit: 'cover' }} />;
  }

  const h = hueOf(seed);
  return (
    <div
      style={{
        ...base,
        display: 'grid',
        placeItems: 'center',
        color: '#fff',
        fontSize: size * 0.4,
        background: `linear-gradient(135deg, hsl(${h} 70% 62%), hsl(${(h + 50) % 360} 70% 42%))`,
      }}
    >
      ♪
    </div>
  );
}
