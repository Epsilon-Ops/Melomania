// Stockage IndexedDB : pistes (fichiers + métadonnées) et banque de pochettes.
// Version 2 : ajout du magasin « covers » sans toucher aux pistes existantes.
const DB_NAME = 'music-player';
const VERSION = 2;

let dbPromise = null;

function open() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('tracks')) db.createObjectStore('tracks', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('covers')) db.createObjectStore('covers', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(store, mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const getAllTracks = () => run('tracks', 'readonly', (s) => s.getAll()).then((r) => r ?? []);
export const saveTrack = (track) => run('tracks', 'readwrite', (s) => s.put(track));
export const deleteTrack = (id) => run('tracks', 'readwrite', (s) => s.delete(id));

export const getAllCovers = () => run('covers', 'readonly', (s) => s.getAll()).then((r) => r ?? []);
export const saveCover = (cover) => run('covers', 'readwrite', (s) => s.put(cover));
export const deleteCover = (id) => run('covers', 'readwrite', (s) => s.delete(id));
