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
  where
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType, isFirebaseInitialized } from '../lib/firebase';

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: any;
  updatedAt?: any;
}

export const deduplicateJournalEntries = (list: JournalEntry[]): JournalEntry[] => {
  const seen = new Set<string>();
  return list.filter(item => {
    if (!item || !item.id) return false;
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};

interface JournalState {
  entries: JournalEntry[];
  loading: boolean;
  unsubscribeRef: (() => void) | null;
  isLocalMode: boolean;
  fetchEntries: () => () => void;
  addEntry: (title: string, content: string) => Promise<string | undefined>;
  updateEntry: (id: string, title: string, content: string) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  switchToLocalFallback: () => void;
}

export const useJournalStore = create<JournalState>((set, get) => ({
  entries: [],
  loading: false,
  unsubscribeRef: null,
  isLocalMode: !isFirebaseInitialized,

  switchToLocalFallback: () => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_journals_${userId}`;
    let localData: JournalEntry[] = [];
    try {
      const saved = localStorage.getItem(localKey);
      if (saved) {
        localData = JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to parse local journals:', e);
    }
    set({ entries: deduplicateJournalEntries(localData), loading: false, isLocalMode: true });
  },

  fetchEntries: () => {
    // Unsubscribe if active
    const oldUnsubscribe = get().unsubscribeRef;
    if (oldUnsubscribe) {
      oldUnsubscribe();
    }

    if (get().isLocalMode || !isFirebaseInitialized) {
      get().switchToLocalFallback();
      return () => {};
    }

    if (!auth.currentUser) {
      set({ entries: [], loading: false, unsubscribeRef: null });
      return () => {};
    }

    set({ loading: true });

    const q = query(
      collection(db, 'journals'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const entries: JournalEntry[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        entries.push({
          id: docSnap.id,
          userId: data.userId,
          title: data.title || '',
          content: data.content || '',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt
        });
      });
      set({ entries: deduplicateJournalEntries(entries), loading: false, isLocalMode: false });
    }, (error) => {
      console.warn('Failed to listen to journals. Activating local fallback...', error);
      get().switchToLocalFallback();
    });

    set({ unsubscribeRef: unsubscribe });
    return unsubscribe;
  },

  addEntry: async (title, content) => {
    const { isLocalMode, entries } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_journals_${userId}`;
      const newId = `local-journal-${Date.now()}`;
      const newEntry: JournalEntry = {
        id: newId,
        userId,
        title: title ? title.trim() : 'Daily Reflection',
        content: content ? content.trim() : '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const nextEntries = [newEntry, ...entries];
      set({ entries: nextEntries });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextEntries));
      } catch (e) {
        console.error('Failed to save local journals:', e);
      }
      return newId;
    }

    if (!auth.currentUser) return;
    try {
      const docRef = await addDoc(collection(db, 'journals'), {
        userId: auth.currentUser.uid,
        title: title ? title.trim() : 'Daily Reflection',
        content: content ? content.trim() : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Failed to add journal entry:', error);
      handleFirestoreError(error, OperationType.CREATE, 'journals');
      throw error;
    }
  },

  updateEntry: async (id, title, content) => {
    const { isLocalMode, entries } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_journals_${userId}`;
      const nextEntries = entries.map(e => {
        if (e.id === id) {
          return {
            ...e,
            title: title ? title.trim() : 'Daily Reflection',
            content: content ? content.trim() : '',
            updatedAt: new Date().toISOString()
          };
        }
        return e;
      });
      set({ entries: nextEntries });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextEntries));
      } catch (e) {
        console.error('Failed to save local journals:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    try {
      const entryDoc = doc(db, 'journals', id);
      await updateDoc(entryDoc, {
        title: title ? title.trim() : 'Daily Reflection',
        content: content ? content.trim() : '',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Failed to update journal entry:', error);
      handleFirestoreError(error, OperationType.UPDATE, `journals/${id}`);
    }
  },

  deleteEntry: async (id) => {
    const { isLocalMode, entries } = get();
    if (isLocalMode) {
      const userId = auth.currentUser?.uid || 'default_user';
      const localKey = `barakah_local_journals_${userId}`;
      const nextEntries = entries.filter(e => e.id !== id);
      set({ entries: nextEntries });
      try {
        localStorage.setItem(localKey, JSON.stringify(nextEntries));
      } catch (e) {
        console.error('Failed to save local journals:', e);
      }
      return;
    }

    if (!auth.currentUser) return;
    try {
      const entryDoc = doc(db, 'journals', id);
      await deleteDoc(entryDoc);
    } catch (error) {
      console.error('Failed to delete journal entry:', error);
      handleFirestoreError(error, OperationType.DELETE, `journals/${id}`);
    }
  }
}));
