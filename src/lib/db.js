// Stockage local des pistes (fichiers audio + métadonnées) dans IndexedDB.
const DB_NAME = 'music-player';
const STORE = 'tracks';

let dbPromise = null;

function open() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = action(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const getAllTracks = () => run('readonly', (s) => s.getAll()).then((r) => r ?? []);
export const saveTrack = (track) => run('readwrite', (s) => s.put(track));
export const deleteTrack = (id) => run('readwrite', (s) => s.delete(id));
