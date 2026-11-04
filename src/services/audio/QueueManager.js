// Logique de file d'attente, sans effet de bord (faciles à tester).

export function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Index du titre suivant (dir = 1) ou précédent (dir = -1) dans `list`.
// Retourne null si la fin est atteinte sans répétition.
export function nextIndex(list, currentId, dir, { shuffle = false, loopAll = true } = {}) {
  if (!list.length) return null;
  const i = list.indexOf(currentId);
  if (shuffle && list.length > 1) {
    let j;
    do {
      j = Math.floor(Math.random() * list.length);
    } while (j === i);
    return j;
  }
  let k = i + dir;
  if (k < 0) k = list.length - 1;
  if (k >= list.length) {
    if (!loopAll) return null;
    k = 0;
  }
  return k;
}

// Déplace un élément de la file « Ensuite » (from/to = positions).
export function moveUpNext(list, from, to) {
  const a = [...list];
  const [item] = a.splice(from, 1);
  a.splice(Math.max(0, Math.min(a.length, to)), 0, item);
  return a;
}
