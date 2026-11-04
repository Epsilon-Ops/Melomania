import { useEffect, useState } from 'react';

// Renvoie la valeur après `delay` ms sans changement (utile pour la recherche).
export function useDebounce(value, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
