const DB_NAME = 'NurulZikrAudioDB';
const DB_VERSION = 1;
const STORE_NAME = 'audio_cache';

export interface CacheEntry {
  key: string; // "${text}_${voice}_${speed}"
  audioData: string; // Base64 audio stream
  text: string;
  voice: string;
  speed: number;
  createdAt: number;
}

function getDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('Failed to open local audio database');
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
  });
}

export async function getAudioFromLocalCache(text: string, voice: string, speed: number): Promise<string | null> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const key = `${text}_${voice}_${speed}`;
      const request = store.get(key);

      request.onsuccess = () => {
        const result = request.result as CacheEntry | undefined;
        resolve(result ? result.audioData : null);
      };

      request.onerror = () => {
        resolve(null);
      };
    });
  } catch (error) {
    console.warn('Failed to retrieve audio from IndexedDB:', error);
    return null;
  }
}

export async function saveAudioToLocalCache(text: string, voice: string, speed: number, audioData: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const key = `${text}_${voice}_${speed}`;
      const entry: CacheEntry = {
        key,
        audioData,
        text,
        voice,
        speed,
        createdAt: Date.now()
      };

      const request = store.put(entry);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.warn('Failed to save audio to IndexedDB:', error);
  }
}

export async function checkAudioIsCached(text: string, voice: string, speed: number): Promise<boolean> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const key = `${text}_${voice}_${speed}`;
      const request = store.getKey(key);

      request.onsuccess = () => {
        resolve(request.result !== undefined);
      };

      request.onerror = () => {
        resolve(false);
      };
    });
  } catch (error) {
    return false;
  }
}

export async function deleteAudioFromLocalCache(text: string, voice: string, speed: number): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const key = `${text}_${voice}_${speed}`;
      const request = store.delete(key);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.warn('Failed to delete specific audio from IndexedDB:', error);
  }
}

export async function clearAllLocalCache(): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.warn('Failed to clear local audio database:', error);
  }
}

export async function getLocalCacheStats(zikrs: { text: string }[], voice: string, speed: number): Promise<{
  cachedCount: number;
  totalCount: number;
  cachedKeys: Set<string>;
}> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.openCursor();
      const cachedKeys = new Set<string>();

      request.onsuccess = (event) => {
        const cursor = (event.target as any).result;
        if (cursor) {
          const entry = cursor.value as CacheEntry;
          // We check if it is for the current voice/speed or collect it
          if (entry.voice === voice && entry.speed === speed) {
            cachedKeys.add(entry.text);
          }
          cursor.continue();
        } else {
          // Finished cursor scan
          let cachedCount = 0;
          zikrs.forEach(z => {
            if (cachedKeys.has(z.text)) {
              cachedCount++;
            }
          });
          resolve({
            cachedCount,
            totalCount: zikrs.length,
            cachedKeys
          });
        }
      };

      request.onerror = () => {
        resolve({ cachedCount: 0, totalCount: zikrs.length, cachedKeys: new Set() });
      };
    });
  } catch (error) {
    return { cachedCount: 0, totalCount: zikrs.length, cachedKeys: new Set() };
  }
}

export async function getAllCachedAudios(): Promise<CacheEntry[]> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result || []);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  } catch (error) {
    console.error('Failed to retrieve all cached audios:', error);
    return [];
  }
}

