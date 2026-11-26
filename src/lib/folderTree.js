// Utilitaires pour l'arborescence des dossiers (parentId = null pour la racine)

export const childrenOf = (folders, parentId = null) =>
  folders.filter((f) => (f.parentId ?? null) === parentId);

// Liste à plat dans l'ordre de l'arbre, avec la profondeur pour l'indentation
export function flattenFolders(folders, parentId = null, depth = 0, out = []) {
  for (const f of childrenOf(folders, parentId)) {
    out.push({ ...f, depth });
    flattenFolders(folders, f.id, depth + 1, out);
  }
  return out;
}

// Tous les descendants d'un dossier (enfants, petits-enfants...)
export function descendantIds(folders, id) {
  const out = [];
  const walk = (pid) =>
    childrenOf(folders, pid).forEach((c) => {
      out.push(c.id);
      walk(c.id);
    });
  walk(id);
  return out;
}

// Chemin de la racine jusqu'au dossier (utilisé pour le fil d'Ariane)
export function pathOf(folders, id) {
  const path = [];
  let cur = folders.find((f) => f.id === id);
  let guard = 0;
  while (cur && guard++ < 50) {
    path.unshift(cur);
    cur = folders.find((f) => f.id === cur.parentId);
  }
  return path;
}
