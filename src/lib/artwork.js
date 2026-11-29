import { hueOf } from './format';

// Pochette de remplacement générée (utilisée par le système quand un titre n'a pas d'image)
export function makeFallbackArt(seed = '') {
  return new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const h = hueOf(seed);
    const grad = g.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, `hsl(${h} 85% 62%)`);
    grad.addColorStop(1, `hsl(${(h + 60) % 360} 85% 38%)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.font = '260px serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('♪', 256, 268);
    c.toBlob((b) => resolve(b), 'image/png');
  });
}
