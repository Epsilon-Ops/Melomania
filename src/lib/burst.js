// Petite explosion d'émojis (DOM léger, supprimé après l'animation)
export function burst(x = window.innerWidth / 2, y = window.innerHeight / 2, items = ['✨', '💎', '🎶', '⭐']) {
  const n = 10;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    const a = (i / n) * Math.PI * 2;
    s.className = 'burst-p';
    s.textContent = items[i % items.length];
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    s.style.setProperty('--dx', `${Math.cos(a) * 70}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * 70}px`);
    document.body.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  }
}
