// Demande au navigateur de ne pas effacer le stockage du site (quand il l'accepte)
export async function ensurePersistent() {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export async function persistStatus() {
  try {
    return (await navigator.storage?.persisted?.()) ?? null;
  } catch {
    return null;
  }
}
