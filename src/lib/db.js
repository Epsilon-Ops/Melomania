// IndexedDB : pistes, banque de pochettes, et « en attente » (titres restaurés depuis une sauvegarde,
// dont le fichier audio n'a pas encore été réimporté).
const DB_NAME = 'music-player';
const VERSION = 3;

let dbPromise = null;

function open() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('tracks')) db.createObjectStore('tracks', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('covers')) db.createObjectStore('covers', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('pending')) db.createObjectStore('pending', { keyPath: 'key' });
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

export const putPending = (rec) => run('pending', 'readwrite', (s) => s.put(rec));
export const getAllPending = () => run('pending', 'readonly', (s) => s.getAll()).then((r) => r ?? []);

// Récupère et supprime un titre en attente (clé « nom|taille » du fichier)
export async function takePending(key) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('pending', 'readwrite');
    const st = tx.objectStore('pending');
    const req = st.get(key);
    req.onsuccess = () => {
      const v = req.result ?? null;
      if (v) st.delete(key);
      resolve(v);
    };
    tx.onerror = () => reject(tx.error);
  });
}
