import { create } from 'zustand';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc, 
  serverTimestamp,
  orderBy,
  setDoc,
  where,
  getDocs,
  limit,
  writeBatch
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType, isFirebaseInitialized } from '../lib/firebase';
import { DEFAULT_ZIKRS } from '../lib/constants';
import { generateTagsForZikrsBatch } from '../lib/gemini';
import { compressBase64Image } from '../lib/utils';

export interface Zikr {
  id: string;
  text: string;
  translation: string;
  transliteration?: string;
  userId: string;
  createdAt: any;
  order: number;
  isFavorite?: boolean;
  tags?: string[];
  imageBackdrop?: string;
  targetCount?: number;
  notes?: string;
  recommendedFocusTime?: number;
  isInfiniteLoop?: boolean;
}

interface ZikrState {
  zikrs: Zikr[];
  rawZikrs: Zikr[];
  adminBackdrops: Record<string, string>;
  favorites: Set<string>;
  loading: boolean;
  isPlayingAll: boolean;
  currentPlayingId: string | null;
  voice: string;
  playbackSpeed: number;
  queue: Zikr[];
  currentIndex: number;
  isLocalMode: boolean;
  
  fetchZikrs: () => (() => void) | undefined;
  toggleFavorite: (zikrId: string) => Promise<void>;
  addZikr: (text: string, translation?: string, transliteration?: string, tags?: string[], targetCount?: number, notes?: string) => Promise<void>;
  updateZikr: (id: string, text: string, translation?: string, transliteration?: string, tags?: string[], targetCount?: number, notes?: string) => Promise<void>;
  updateZikrNotes: (id: string, notes: string, recommendedFocusTime?: number | null) => Promise<void>;
  updateZikrInfiniteLoop: (id: string, isInfiniteLoop: boolean) => Promise<void>;
  updateZikrBackdrop: (id: string, imageBackdrop: string | null) => Promise<void>;
  deleteZikr: (id: string) => Promise<void>;
  updateZikrOrder: (reorderedZikrs: Zikr[]) => Promise<void>;
  seedInitialData: () => Promise<void>;
  syncDefaultZikrs: () => Promise<number | undefined>;
  autoTagMissingZikrs: (forceAll?: boolean) => Promise<number>;
  setPlayingAll: (playing: boolean) => void;
  setCurrentPlaying: (id: string | null) => void;
  setVoice: (voice: string) => void;
  setPlaybackSpeed: (speed: number) => void;
  setQueue: (zikrs: Zikr[]) => void;
  addToQueue: (zikr: Zikr) => void;
  removeFromQueue: (zikrId: string) => void;
  moveQueueItem: (from: number, to: number) => void;
  nextZikr: () => Zikr | null;
  prevZikr: () => Zikr | null;
  setCurrentIndex: (index: number) => void;
  switchToLocalFallback: () => void;
  activeUnsubZikrs: (() => void) | null;
  activeUnsubFavs: (() => void) | null;
  setOfflineMode: (offline: boolean) => void;
}

export const getDefaultTagsForText = (text: string, translation: string): string[] => {
  const tLower = text.toLowerCase();
  const trLower = translation.toLowerCase();
  const tags: string[] = [];
  
  if (
    tLower.includes("সুবাহানআল্লাহ") || 
    tLower.includes("সুবহানাল্লাহ") || 
    tLower.includes("আলহামদুলিল্লাহ") || 
    tLower.includes("আল্লাহু আকবর") || 
    trLower.includes("subhanallah") || 
    trLower.includes("alhamdulillah") || 
    trLower.includes("allahu akbar") || 
    trLower.includes("glory") || 
    trLower.includes("praise")
  ) {
    tags.push("Morning", "Evening", "Praise");
  }
  
  if (
    tLower.includes("আস্তাগফিরুল্লাহ") || 
    trLower.includes("forgive") || 
    trLower.includes("istighfar") || 
    trLower.includes("master of forgiveness")
  ) {
    tags.push("Morning", "Evening");
  }
  
  if (
    tLower.includes("আজিরনি মিনান্নার") || 
    tLower.includes("তাওয়াক্কালতু") || 
    tLower.includes("লা হাওলা") || 
    tLower.includes("আশ্রয়") || 
    trLower.includes("save me") || 
    trLower.includes("protect") || 
    trLower.includes("refuge") || 
    trLower.includes("rely") || 
    trLower.includes("might") || 
    trLower.includes("power")
  ) {
    tags.push("Protection");
  }
  
  if (tags.length === 0) {
    const code = text.charCodeAt(0) % 3;
    if (code === 0) tags.push("Morning");
    else if (code === 1) tags.push("Evening");
    else tags.push("Protection");
  }
  
  return tags;
};

export const deduplicateZikrs = (list: Zikr[]): Zikr[] => {
  const seen = new Set<string>();
  return list.filter(z => {
    if (!z || !z.id) return false;
    if (seen.has(z.id)) return false;
    seen.add(z.id);
    return true;
  });
};

export const useZikrStore = create<ZikrState>((set, get) => ({
  zikrs: [],
  rawZikrs: [],
  adminBackdrops: {},
  favorites: new Set(),
  loading: true,
  isPlayingAll: false,
  currentPlayingId: null,
  voice: 'Charon',
  playbackSpeed: 1.0,
  queue: [],
  currentIndex: -1,
  isLocalMode: (!isFirebaseInitialized) || (typeof window !== 'undefined' ? (localStorage.getItem('barakah_offline_mode_preferred') === 'true') : false),
  activeUnsubZikrs: null,
  activeUnsubFavs: null,

  switchToLocalFallback: () => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_zikrs_${userId}`;
    const localFavKey = `barakah_local_favorites_${userId}`;
    
    let localData: Zikr[] = [];
    try {
      const saved = localStorage.getItem(localKey);
      if (saved) {
        localData = JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to parse local zikrs:', e);
    }

    if (localData.length === 0) {
      // Map DEFAULT_ZIKRS as fallback
      localData = DEFAULT_ZIKRS.map((z, idx) => ({
        id: `local-zikr-${idx}`,
        text: z.text,
        translation: z.translation,
        userId: userId,
        createdAt: new Date().toISOString(),
        order: idx,
        tags: getDefaultTagsForText(z.text, z.translation)
      }));
      try {
        localStorage.setItem(localKey, JSON.stringify(localData));
      } catch (e) {
        console.error('Failed to save default zikrs to localStorage:', e);
      }
    }

    // Load favorites
    let favSet = new Set<string>();
    try {
      const savedFavs = localStorage.getItem(localFavKey);
      if (savedFavs) {
        favSet = new Set(JSON.parse(savedFavs));
      }
    } catch (e) {
      console.error('Failed to parse local favorites:', e);
    }

    const dedupedData = deduplicateZikrs(localData);

    set({ 
      rawZikrs: dedupedData, 
      zikrs: dedupedData, 
      favorites: favSet, 
      loading: false, 
      isLocalMode: true 
    });
  },

  fetchZikrs: () => {
    // Check if we are in local offline mode
    if (get().isLocalMode || !isFirebaseInitialized) {
      get().switchToLocalFallback();
      return () => {};
    }

    if (!auth.currentUser) return;

    // Unsubscribe from any active listeners to avoid duplicates
    const { activeUnsubZikrs, activeUnsubFavs } = get();
    if (activeUnsubZikrs) {
      try { activeUnsubZikrs(); } catch (e) { console.warn(e); }
    }
    if (activeUnsubFavs) {
      try { activeUnsubFavs(); } catch (e) { console.warn(e); }
    }

    // Listen for user-owned zikrs
    const q = query(
      collection(db, 'zikrs'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('order', 'asc')
    );

    // Fetch admin-owned backdrops exactly once instead of real-time listening to optimize read count
    if (auth.currentUser.uid !== 'bFNgH0aKyNelj675Sj2xTldRvuX2') {
      const adminQ = query(
        collection(db, 'zikrs'),
        where('userId', '==', 'bFNgH0aKyNelj675Sj2xTldRvuX2')
      );
      getDocs(adminQ).then((snapshot) => {
        const backdrops: Record<string, string> = {};
        snapshot.docs.forEach(doc => {
          const data = doc.data();
          if (data.text && data.imageBackdrop) {
            backdrops[data.text.trim()] = data.imageBackdrop;
          }
        });
        
        const { rawZikrs, isLocalMode } = get();
        if (isLocalMode) return; // ignore admin backdrops in local mode

        const merged = deduplicateZikrs(rawZikrs.map(z => ({
          ...z,
          imageBackdrop: z.imageBackdrop || backdrops[z.text.trim()] || undefined
        })));
        
        set({ adminBackdrops: backdrops, zikrs: merged });
      }).catch((error) => {
        console.error('Failed to fetch admin backdrops:', error);
      });
    }

    const unsubZikrs = onSnapshot(q, async (snapshot) => {
      const raw = deduplicateZikrs(snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Zikr[]);
      
      const { adminBackdrops } = get();
      const merged = deduplicateZikrs(raw.map(z => ({
        ...z,
        imageBackdrop: z.imageBackdrop || adminBackdrops[z.text.trim()] || undefined
      })));

      set({ rawZikrs: raw, zikrs: merged, loading: false, isLocalMode: false });

      // Auto-heal/sync if the user has an incomplete default collection
      // (e.g., they only got 15 due to previous write rule failures, but expect all 63)
      if (raw.length > 0) {
        const store = get();
        
        // 1. Incomplete default collection recovery
        if (raw.length < DEFAULT_ZIKRS.length && !(store as any)._isHealing) {
          (store as any)._isHealing = true;
          try {
            console.log(`Auto-healing: restoring missing default zikrs. Current: ${raw.length} / expected: ${DEFAULT_ZIKRS.length}`);
            await store.syncDefaultZikrs();
          } catch (e) {
            console.error('Auto-healing failed:', e);
          } finally {
            (store as any)._isHealing = false;
          }
        }

        // 2. Auto-tag missing existing Zikrs background check
        const missingTags = raw.filter(z => !z.tags || z.tags.length === 0);
        if (missingTags.length > 0 && !(store as any)._isAutoTagging) {
          (store as any)._isAutoTagging = true;
          try {
            console.log(`Auto-tagging triggered: found ${missingTags.length} Zikrs without tags.`);
            await store.autoTagMissingZikrs();
          } catch (e) {
            console.error('Auto-tagging background task failed:', e);
          } finally {
            (store as any)._isAutoTagging = false;
          }
        }
      }
    }, (error) => {
      console.warn('Failed to listen to zikrs in fetchZikrs. Activating local fallback...', error);
      get().switchToLocalFallback();
      handleFirestoreError(error, OperationType.LIST, 'zikrs');
    });

    // Listen for user favorites
    const favQ = query(collection(db, `users/${auth.currentUser.uid}/favorites`));
    const unsubFavs = onSnapshot(favQ, (snapshot) => {
      const favSet = new Set(snapshot.docs.map(doc => doc.id));
      set({ favorites: favSet });
    }, (error) => {
      console.warn('Failed to listen to favorites in fetchZikrs. Activating local fallback...', error);
      get().switchToLocalFallback();
      handleFirestoreError(error, OperationType.LIST, `users/${auth.currentUser?.uid}/favorites`);
    });

    set({ activeUnsubZikrs: unsubZikrs, activeUnsubFavs: unsubFavs });

    return () => {
      unsubZikrs();
      unsubFavs();
      set({ activeUnsubZikrs: null, activeUnsubFavs: null });
    };
  },

  setOfflineMode: (offline: boolean) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('barakah_offline_mode_preferred', String(offline));
    }
    
    if (offline) {
      const { activeUnsubZikrs, activeUnsubFavs } = get();
      if (activeUnsubZikrs) {
        try { activeUnsubZikrs(); } catch (e) { console.warn(e); }
      }
      if (activeUnsubFavs) {
        try { activeUnsubFavs(); } catch (e) { console.warn(e); }
      }
      set({ 
        isLocalMode: true, 
        activeUnsubZikrs: null, 
        activeUnsubFavs: null 
      });
      get().switchToLocalFallback();
    } else {
      set({ 
        isLocalMode: false, 
        loading: true 
      });
      get().fetchZikrs();
    }
  },

  toggleFavorite: async (zikrId) => {
    const { isLocalMode, favorites } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localFavKey = `barakah_local_favorites_${userId}`;
      const nextFavorites = new Set(favorites);
      if (nextFavorites.has(zikrId)) {
        nextFavorites.delete(zikrId);
      } else {
        nextFavorites.add(zikrId);
      }
      set({ favorites: nextFavorites });
      try {
        localStorage.setItem(localFavKey, JSON.stringify(Array.from(nextFavorites)));
      } catch (e) {
        console.error('Failed to save local favorites:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const favRef = doc(db, `users/${userId}/favorites`, zikrId);

    try {
      if (favorites.has(zikrId)) {
        await deleteDoc(favRef);
      } else {
        await setDoc(favRef, { addedAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/favorites/${zikrId}`);
    }
  },

  addZikr: async (text, translation = '', transliteration = '', tags = [], targetCount, notes = '') => {
    const { isLocalMode, zikrs } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_zikrs_${userId}`;
      const newZikr: Zikr = {
        id: `local-zikr-${Date.now()}`,
        text,
        translation,
        transliteration,
        userId,
        createdAt: new Date().toISOString(),
        order: zikrs.length,
        tags,
        targetCount: targetCount !== undefined ? Number(targetCount) : undefined,
        notes: notes || ''
      };
      const nextZikrs = [...zikrs, newZikr];
      set({ rawZikrs: nextZikrs, zikrs: nextZikrs });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextZikrs));
      } catch (e) {
        console.error('Failed to save local zikrs:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    try {
      await addDoc(collection(db, 'zikrs'), {
        text,
        translation,
        transliteration,
        userId: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        order: get().zikrs.length + 1,
        tags,
        targetCount: targetCount !== undefined ? Number(targetCount) : null,
        notes: notes || ''
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'zikrs');
    }
  },

  updateZikr: async (id, text, translation = '', transliteration = '', tags = [], targetCount, notes = '') => {
    const { isLocalMode, zikrs } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_zikrs_${userId}`;
      const nextZikrs = zikrs.map(z => {
        if (z.id === id) {
          return {
            ...z,
            text: text.trim(),
            translation: translation?.trim() || '',
            transliteration: transliteration?.trim() || '',
            tags,
            targetCount: targetCount !== undefined ? Number(targetCount) : undefined,
            notes: notes || ''
          };
        }
        return z;
      });
      set({ rawZikrs: nextZikrs, zikrs: nextZikrs });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextZikrs));
      } catch (e) {
        console.error('Failed to save local zikrs:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    try {
      const zikrDoc = doc(db, 'zikrs', id);
      await updateDoc(zikrDoc, {
        text: text.trim(),
        translation: translation?.trim() || '',
        transliteration: transliteration?.trim() || '',
        tags,
        targetCount: targetCount !== undefined ? Number(targetCount) : null,
        notes: notes || '',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Update failed for ID:', id, error);
      handleFirestoreError(error, OperationType.UPDATE, `zikrs/${id}`);
    }
  },

  updateZikrNotes: async (id, notes, recommendedFocusTime) => {
    const { isLocalMode, zikrs } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_zikrs_${userId}`;
      const nextZikrs = zikrs.map(z => {
        if (z.id === id) {
          const updated: Zikr = { ...z, notes: notes || '' };
          if (recommendedFocusTime !== undefined) {
            updated.recommendedFocusTime = recommendedFocusTime ?? undefined;
          }
          return updated;
        }
        return z;
      });
      set({ rawZikrs: nextZikrs, zikrs: nextZikrs });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextZikrs));
      } catch (e) {
        console.error('Failed to save local zikrs:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    try {
      const zikrDoc = doc(db, 'zikrs', id);
      const updateData: any = {
        notes: notes || '',
        updatedAt: serverTimestamp()
      };
      if (recommendedFocusTime !== undefined) {
        updateData.recommendedFocusTime = recommendedFocusTime;
      }
      await updateDoc(zikrDoc, updateData);
    } catch (error) {
      console.error('Update notes failed for ID:', id, error);
      handleFirestoreError(error, OperationType.UPDATE, `zikrs/${id}`);
    }
  },

  updateZikrInfiniteLoop: async (id, isInfiniteLoop) => {
    const { isLocalMode, zikrs } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_zikrs_${userId}`;
      const nextZikrs = zikrs.map(z => {
        if (z.id === id) {
          return { ...z, isInfiniteLoop };
        }
        return z;
      });
      set({ rawZikrs: nextZikrs, zikrs: nextZikrs });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextZikrs));
      } catch (e) {
        console.error('Failed to save local zikrs:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    try {
      const zikrDoc = doc(db, 'zikrs', id);
      await updateDoc(zikrDoc, {
        isInfiniteLoop,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Update infinite loop failed for ID:', id, error);
      handleFirestoreError(error, OperationType.UPDATE, `zikrs/${id}`);
    }
  },

  updateZikrBackdrop: async (id, imageBackdrop) => {
    const { isLocalMode, zikrs } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_zikrs_${userId}`;
      let compressed = imageBackdrop;
      if (imageBackdrop) {
        try {
          compressed = await compressBase64Image(imageBackdrop, 960, 0.65);
        } catch (e) {
          console.error(e);
        }
      }
      const nextZikrs = zikrs.map(z => {
        if (z.id === id) {
          return { ...z, imageBackdrop: compressed ?? undefined };
        }
        return z;
      });
      set({ rawZikrs: nextZikrs, zikrs: nextZikrs });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextZikrs));
      } catch (e) {
        console.error('Failed to save local zikrs:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    try {
      let compressed = imageBackdrop;
      if (imageBackdrop) {
        compressed = await compressBase64Image(imageBackdrop, 960, 0.65);
      }
      const zikrDoc = doc(db, 'zikrs', id);
      await updateDoc(zikrDoc, {
        imageBackdrop: compressed,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Update backdrop failed for ID:', id, error);
    }
  },

  deleteZikr: async (id) => {
    const { isLocalMode, zikrs } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_zikrs_${userId}`;
      const nextZikrs = zikrs.filter(z => z.id !== id);
      set({ rawZikrs: nextZikrs, zikrs: nextZikrs });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextZikrs));
      } catch (e) {
        console.error('Failed to save local zikrs:', e);
      }
      return;
    }

    try {
      await deleteDoc(doc(db, 'zikrs', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `zikrs/${id}`);
    }
  },

  updateZikrOrder: async (reorderedZikrs) => {
    const { isLocalMode } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_zikrs_${userId}`;
      const nextZikrs = reorderedZikrs.map((z, idx) => ({ ...z, order: idx }));
      set({ rawZikrs: nextZikrs, zikrs: nextZikrs });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextZikrs));
      } catch (e) {
        console.error('Failed to save local zikrs:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    try {
      const batch = writeBatch(db);
      reorderedZikrs.forEach((zikr, index) => {
        const docRef = doc(db, 'zikrs', zikr.id);
        batch.update(docRef, { order: index });
      });
      await batch.commit();
    } catch (error) {
      console.error('Batch order update failed:', error);
      handleFirestoreError(error, OperationType.UPDATE, 'zikrs/batch');
    }
  },

  seedInitialData: async () => {
    if (get().isLocalMode) return;
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    
    let attempt = 1;
    while (attempt <= 3) {
      try {
        // Only seed if they have absolutely nothing
        const snapshot = await getDocs(query(collection(db, 'zikrs'), where('userId', '==', userId), limit(1)));
        if (snapshot.empty) {
          console.log('Seeding initial data for user:', userId);
          for (const [index, zikr] of DEFAULT_ZIKRS.entries()) {
            try {
              await addDoc(collection(db, 'zikrs'), {
                ...zikr,
                userId: userId,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                order: index,
                tags: getDefaultTagsForText(zikr.text, zikr.translation)
              });
            } catch (e) {
              console.error('Failed to seed:', zikr.text, e);
            }
          }
        }
        break; // Success, exit retry loop
      } catch (error: any) {
        const isPermissionDenied = error?.code === 'permission-denied' || 
                                   error?.message?.includes('permission') || 
                                   String(error).toLowerCase().includes('permission');
        if (isPermissionDenied && attempt < 3) {
          console.warn(`[Seed] Permission denied on attempt ${attempt}. Waiting 1s before retry...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
          attempt++;
        } else {
          console.error('Failed to seed initial data:', error);
          break; // Stop retrying for non-permission errors or if attempts exhausted
        }
      }
    }
  },

  syncDefaultZikrs: async () => {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const { zikrs } = get();
    
    // Get existing texts to avoid duplicates
    const existingTexts = new Set(zikrs.map(z => z.text));
    let addedCount = 0;

    for (const [index, zikr] of DEFAULT_ZIKRS.entries()) {
      if (!existingTexts.has(zikr.text)) {
        try {
          await addDoc(collection(db, 'zikrs'), {
            ...zikr,
            userId: userId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            order: zikrs.length + addedCount,
            tags: getDefaultTagsForText(zikr.text, zikr.translation)
          });
          addedCount++;
        } catch (e) {
          console.error('Failed to sync item:', zikr.text, e);
        }
      }
    }
    return addedCount;
  },

  autoTagMissingZikrs: async (forceAll: boolean = false) => {
    if (!auth.currentUser) return 0;
    const { zikrs } = get();
    
    // Find Zikrs that need tagging (or all of them if forceAll is true)
    const zikrsToTag = forceAll 
      ? zikrs 
      : zikrs.filter(z => !z.tags || z.tags.length === 0 || (z.tags.length === 1 && z.tags[0] === ''));
      
    if (zikrsToTag.length === 0) return 0;

    let updatedCount = 0;
    try {
      // We will batch-process these candidates in chunks of 15 to avoid Gemini rate limits or payload limits
      const chunkSize = 15;
      const batchesOfZikrs: typeof zikrsToTag[] = [];
      for (let i = 0; i < zikrsToTag.length; i += chunkSize) {
        batchesOfZikrs.push(zikrsToTag.slice(i, i + chunkSize));
      }

      console.log(`[autoTagMissingZikrs] Processing ${zikrsToTag.length} Zikrs in ${batchesOfZikrs.length} AI batch(es). ForceAll: ${forceAll}`);

      // Call Gemini for each chunk
      const firestoreBatch = writeBatch(db);
      
      for (const chunk of batchesOfZikrs) {
        try {
          const mappingInput = chunk.map(z => ({
            id: z.id,
            text: z.text,
            translation: z.translation
          }));
          
          const result = await generateTagsForZikrsBatch(mappingInput);
          if (result && result.tags) {
            result.tags.forEach(item => {
              if (item.suggestedTags && item.suggestedTags.length > 0) {
                const docRef = doc(db, 'zikrs', item.zikrId);
                firestoreBatch.update(docRef, { 
                  tags: item.suggestedTags,
                  updatedAt: serverTimestamp()
                });
                updatedCount++;
              }
            });
          }
        } catch (geminiError) {
          console.error('[autoTagMissingZikrs] Gemini batch tagging failed, falling back to local tagger for this batch:', geminiError);
          // Fallback to local high-speed tagging for this chunk if Gemini fails or lacks key
          chunk.forEach(z => {
            const fallbackTags = getDefaultTagsForText(z.text, z.translation);
            const docRef = doc(db, 'zikrs', z.id);
            firestoreBatch.update(docRef, { 
              tags: fallbackTags,
              updatedAt: serverTimestamp()
            });
            updatedCount++;
          });
        }
      }

      if (updatedCount > 0) {
        console.log(`[autoTagMissingZikrs] Committing batch Firestore updates for ${updatedCount} Zikrs.`);
        await firestoreBatch.commit();
      }
    } catch (error) {
      console.error('[autoTagMissingZikrs] Batch operation failed entirely:', error);
    }
    return updatedCount;
  },

  setPlayingAll: (playing) => set({ isPlayingAll: playing }),
  setCurrentPlaying: (id) => set({ currentPlayingId: id }),
  setVoice: (voice) => set({ voice }),
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
  
  setQueue: (queue) => set({ queue, currentIndex: queue.length > 0 ? 0 : -1 }),
  
  addToQueue: (zikr) => {
    const { queue } = get();
    if (!queue.find(z => z.id === zikr.id)) {
      set({ queue: [...queue, zikr] });
    }
  },

  removeFromQueue: (zikrId) => {
    const { queue, currentIndex } = get();
    const newQueue = queue.filter(z => z.id !== zikrId);
    let newIndex = currentIndex;
    if (currentIndex >= newQueue.length) newIndex = newQueue.length - 1;
    set({ queue: newQueue, currentIndex: newIndex });
  },

  moveQueueItem: (from, to) => {
    const { queue, currentIndex } = get();
    if (to < 0 || to >= queue.length) return;
    
    const newQueue = [...queue];
    const [movedItem] = newQueue.splice(from, 1);
    newQueue.splice(to, 0, movedItem);
    
    let newIndex = currentIndex;
    if (currentIndex === from) newIndex = to;
    else if (currentIndex > from && currentIndex <= to) newIndex--;
    else if (currentIndex < from && currentIndex >= to) newIndex++;
    
    set({ queue: newQueue, currentIndex: newIndex });
  },

  nextZikr: () => {
    const { queue, currentIndex } = get();
    if (currentIndex < queue.length - 1) {
      const nextIndex = currentIndex + 1;
      const zikr = queue[nextIndex];
      set({ currentIndex: nextIndex, currentPlayingId: zikr.id });
      return zikr;
    }
    return null;
  },

  prevZikr: () => {
    const { queue, currentIndex } = get();
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      const zikr = queue[prevIndex];
      set({ currentIndex: prevIndex, currentPlayingId: zikr.id });
      return zikr;
    }
    return null;
  },

  setCurrentIndex: (index) => {
    const { queue } = get();
    if (index >= 0 && index < queue.length) {
      set({ currentIndex: index, currentPlayingId: queue[index].id });
    }
  }
}));
