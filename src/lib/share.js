// Récupère les fichiers déposés par le service worker lors d'un « Partager » vers Melomania
const CACHE = 'melomania-share-inbox';

export async function takeSharedFiles() {
  if (!('caches' in window)) return [];
  const cache = await caches.open(CACHE);
  const files = [];
  for (const req of await cache.keys()) {
    const res = await cache.match(req);
    if (!res) continue;
    const name = decodeURIComponent(res.headers.get('X-Filename') || 'partage');
    files.push(new File([await res.blob()], name, { type: res.headers.get('Content-Type') || '' }));
    await cache.delete(req);
  }
  return files;
}
