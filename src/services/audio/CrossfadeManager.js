// Décide quand démarrer un fondu enchaîné ou un fondu de sortie.

// Vrai quand il reste moins de `crossfadeSec` secondes et que le fondu n'est pas déjà lancé.
export function shouldCrossfade({ time, duration, crossfadeSec, busy }) {
  if (!crossfadeSec || busy || !(duration > 0)) return false;
  return duration - time <= crossfadeSec && time < duration;
}

// Fondu de sortie simple (sans enchaînement) quand le fondu enchaîné est désactivé.
export function shouldFadeOut({ time, duration, fadeOutSec, done }) {
  if (!fadeOutSec || done || !(duration > 0)) return false;
  return duration - time <= fadeOutSec;
}
