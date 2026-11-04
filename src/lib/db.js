// Stockage des fichiers (audio, vidéo, pochettes) dans IndexedDB.
// Les fichiers survivent au rechargement et restent lisibles hors ligne.
// Clés : "<id du titre>" pour le média, "c:<id du titre>" pour la pochette.

const DB_NAME = 'melomania';
const STORE = 'files';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(request?.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export const putFile = (key, blob) => run('readwrite', (s) => s.put(blob, key));
export const getFile = (key) => run('readonly', (s) => s.get(key));
export const deleteFile = (key) => run('readwrite', (s) => s.delete(key));
