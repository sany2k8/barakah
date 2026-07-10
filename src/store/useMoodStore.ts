import { create } from 'zustand';
import { auth } from '../lib/firebase';

export interface MoodLog {
  id: string;
  zikrId: string;
  zikrName: string;
  preMood: string;
  postMood: string;
  count: number;
  durationSeconds?: number;
  timestamp: string;
}

interface MoodState {
  logs: MoodLog[];
  initLogs: () => void;
  addMoodLog: (zikrId: string, zikrName: string, preMood: string, postMood: string, count: number, durationSeconds?: number) => void;
  clearLogs: () => void;
}

export const useMoodStore = create<MoodState>((set, get) => ({
  logs: [],

  initLogs: () => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_moodlogs_v1_${userId}`;
    try {
      const saved = localStorage.getItem(localKey);
      if (saved) {
        set({ logs: JSON.parse(saved) });
      } else {
        set({ logs: [] });
      }
    } catch (e) {
      console.error('Failed to parse mood logs:', e);
      set({ logs: [] });
    }
  },

  addMoodLog: (zikrId: string, zikrName: string, preMood: string, postMood: string, count: number, durationSeconds?: number) => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_moodlogs_v1_${userId}`;
    const newLog: MoodLog = {
      id: `moodlog-${Date.now()}`,
      zikrId,
      zikrName,
      preMood,
      postMood,
      count,
      durationSeconds,
      timestamp: new Date().toISOString()
    };
    const updated = [newLog, ...get().logs];
    set({ logs: updated });
    localStorage.setItem(localKey, JSON.stringify(updated));
  },

  clearLogs: () => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_moodlogs_v1_${userId}`;
    set({ logs: [] });
    localStorage.removeItem(localKey);
  }
}));
