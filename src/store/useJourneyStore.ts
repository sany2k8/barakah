import { create } from 'zustand';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, getDocs, setDoc, doc, deleteDoc } from 'firebase/firestore';

export interface JourneyZikr {
  zikrId: string;
  name: string;
  text: string;
  transliteration?: string;
  target: number;
}

export interface DayConfig {
  dayNum: number;
  reflection: string;
  zikrs: JourneyZikr[];
}

export interface Journey {
  id: string;
  title: string;
  description: string;
  icon: string; // Emoji representing the vibe
  durationDays: number;
  badge: string;
  color: string; // Tailwind colors
  days: DayConfig[];
}

export interface UserJourneyProgress {
  journeyId: string;
  currentDay: number; // 1-indexed
  completedDays: number[]; // e.g., [1, 2, 3]
  enrolledAt: string;
  progress: { [dayNum: number]: { [zikrId: string]: number } };
}

// 2 predefined journeys: "7-Day Anxiety Relief Pathway" and "Morning Barakah Routine"
export const PREDEFINED_JOURNEYS: Journey[] = [
  {
    id: 'anxiety-relief',
    title: '7-Day Anxiety Relief',
    description: 'A progressive spiritual pathway to quiet the mind, release worry, and find tranquil anchor points in the Divine remembrance.',
    icon: '🌅',
    durationDays: 7,
    badge: 'Anxiety Relief',
    color: 'from-sky-500/10 to-teal-500/10 border-teal-500/20 text-teal-300',
    days: [
      {
        dayNum: 1,
        reflection: '“Verily, in the remembrance of Allah do hearts find rest.” (Quran 13:28). True calm begins when we pause to let the sacred words settle deep in our chest.',
        zikrs: [
          { zikrId: 'astaghfirullah', name: 'Astaghfirullah', text: 'أَسْتَغْفِرُ اللَّهَ', transliteration: 'Astaghfirullah', target: 33 },
          { zikrId: 'la-hawla', name: 'La Hawla wa la Quwwata illa billah', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', transliteration: 'La hawla wa la quwwata illa billah', target: 33 }
        ]
      },
      {
        dayNum: 2,
        reflection: 'Surrendering control is the ultimate antidote to anxiety. When we proclaim “Allah is Sufficient for us,” we lay down the heavy burden of managing the future.',
        zikrs: [
          { zikrId: 'hasbunallah', name: 'Hasbunallahu Wa Ni’mal Wakeel', text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', transliteration: 'Hasbunallahu wa ni’mal wakeel', target: 33 },
          { zikrId: 'astaghfirullah', name: 'Astaghfirullah', text: 'أَسْتَغْفِرُ اللَّهَ', transliteration: 'Astaghfirullah', target: 33 }
        ]
      },
      {
        dayNum: 3,
        reflection: 'Patience is not passive waiting; it is active trust. Every difficulty is met with an inner shield of prayer and hope.',
        zikrs: [
          { zikrId: 'la-hawla', name: 'La Hawla wa la Quwwata illa billah', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', transliteration: 'La hawla wa la quwwata illa billah', target: 33 },
          { zikrId: 'hasbunallah', name: 'Hasbunallahu Wa Ni’mal Wakeel', text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', transliteration: 'Hasbunallahu wa ni’mal wakeel', target: 33 }
        ]
      },
      {
        dayNum: 4,
        reflection: 'Your chest is a vessel. When you wash it with forgiveness (Istighfar), you make space for serene clarity to bloom.',
        zikrs: [
          { zikrId: 'astaghfirullah', name: 'Astaghfirullah', text: 'أَسْتَغْفِرُ اللَّهَ', transliteration: 'Astaghfirullah', target: 50 },
          { zikrId: 'la-hawla', name: 'La Hawla wa la Quwwata illa billah', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', transliteration: 'La hawla wa la quwwata illa billah', target: 50 }
        ]
      },
      {
        dayNum: 5,
        reflection: 'Feel the rhythmic alignment of your heart and breath. There is no power or change except by the Creator of the cosmos.',
        zikrs: [
          { zikrId: 'la-hawla', name: 'La Hawla wa la Quwwata illa billah', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', transliteration: 'La hawla wa la quwwata illa billah', target: 99 },
          { zikrId: 'hasbunallah', name: 'Hasbunallahu Wa Ni’mal Wakeel', text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', transliteration: 'Hasbunallahu wa ni’mal wakeel', target: 33 }
        ]
      },
      {
        dayNum: 6,
        reflection: 'The whisperings of doubt thrive in silence. Drown them out with loops of remembrance that shield your mind.',
        zikrs: [
          { zikrId: 'astaghfirullah', name: 'Astaghfirullah', text: 'أَسْتَغْفِرُ اللَّهَ', transliteration: 'Astaghfirullah', target: 99 },
          { zikrId: 'hasbunallah', name: 'Hasbunallahu Wa Ni’mal Wakeel', text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', transliteration: 'Hasbunallahu wa ni’mal wakeel', target: 99 }
        ]
      },
      {
        dayNum: 7,
        reflection: 'You have walked the path of remembrance for 7 days. Your heart is lighter, your anchor is secure, and you are enveloped in the tranquility of Al-Wakeel. Continue your daily focus to maintain this peace.',
        zikrs: [
          { zikrId: 'astaghfirullah', name: 'Astaghfirullah', text: 'أَسْتَغْفِرُ اللَّهَ', transliteration: 'Astaghfirullah', target: 100 },
          { zikrId: 'hasbunallah', name: 'Hasbunallahu Wa Ni’mal Wakeel', text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', transliteration: 'Hasbunallahu wa ni’mal wakeel', target: 100 },
          { zikrId: 'la-hawla', name: 'La Hawla wa la Quwwata illa billah', text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', transliteration: 'La hawla wa la quwwata illa billah', target: 100 }
        ]
      }
    ]
  },
  {
    id: 'morning-barakah',
    title: 'Morning Barakah Routine',
    description: 'Transform your morning energy into a high-resonance field of gratitude, praise, and focus to carry blessings throughout your day.',
    icon: '☀️',
    durationDays: 7,
    badge: 'Morning Barakah',
    color: 'from-amber-500/10 to-orange-500/10 border-amber-500/20 text-amber-300',
    days: [
      {
        dayNum: 1,
        reflection: 'Starting the morning with "Subhanallah" (Praise) cleanses the slate. Praise opens the doors of abundance and fills your morning with spiritual oxygen.',
        zikrs: [
          { zikrId: 'subhanallah', name: 'Subhanallah', text: 'سُبْحَانَ اللَّهِ', transliteration: 'Subhanallah', target: 33 },
          { zikrId: 'alhamdulillah', name: 'Alhamdulillah', text: 'الْحَمْدُ لِلَّهِ', transliteration: 'Alhamdulillah', target: 33 }
        ]
      },
      {
        dayNum: 2,
        reflection: '"Alhamdulillah" is not just a word; it is an active heart posture. State your gratitudes clearly as you tap this morning, and watch your barakah multiply.',
        zikrs: [
          { zikrId: 'alhamdulillah', name: 'Alhamdulillah', text: 'الْحَمْدُ لِلَّهِ', transliteration: 'Alhamdulillah', target: 50 },
          { zikrId: 'allahu-akbar', name: 'Allahu Akbar', text: 'اللَّهُ أَكْبَرُ', transliteration: 'Allahu Akbar', target: 33 }
        ]
      },
      {
        dayNum: 3,
        reflection: 'As the sun climbs, declare the Unity and Sovereignty of the Creator. It aligns your daily goals with eternal peace.',
        zikrs: [
          { zikrId: 'la-ilaha', name: 'La ilaha illallah', text: 'لَا إِلَهَ إِلَّا اللَّهُ', transliteration: 'La ilaha illallah', target: 33 },
          { zikrId: 'subhanallah', name: 'Subhanallah', text: 'سُبْحَانَ اللَّهِ', transliteration: 'Subhanallah', target: 33 }
        ]
      },
      {
        dayNum: 4,
        reflection: 'Increase your morning capacity today. A mind that sits in morning remembrance moves through the day with effortless grace and shield.',
        zikrs: [
          { zikrId: 'subhanallah', name: 'Subhanallah', text: 'سُبْحَانَ اللَّهِ', transliteration: 'Subhanallah', target: 50 },
          { zikrId: 'alhamdulillah', name: 'Alhamdulillah', text: 'الْحَمْدُ لِلَّهِ', transliteration: 'Alhamdulillah', target: 50 },
          { zikrId: 'allahu-akbar', name: 'Allahu Akbar', text: 'اللَّهُ أَكْبَرُ', transliteration: 'Allahu Akbar', target: 50 }
        ]
      },
      {
        dayNum: 5,
        reflection: 'Grateful hearts always attract more reasons to be grateful. Dwell in Alhamdulillah loops to expand your daily capacity.',
        zikrs: [
          { zikrId: 'alhamdulillah', name: 'Alhamdulillah', text: 'الْحَمْدُ لِلَّهِ', transliteration: 'Alhamdulillah', target: 99 },
          { zikrId: 'la-ilaha', name: 'La ilaha illallah', text: 'لَا إِلَهَ إِلَّا اللَّهُ', transliteration: 'La ilaha illallah', target: 33 }
        ]
      },
      {
        dayNum: 6,
        reflection: 'Before starting your task list, declare that Allah is Greater than any chore, trial, or anxiety you face today.',
        zikrs: [
          { zikrId: 'allahu-akbar', name: 'Allahu Akbar', text: 'اللَّهُ أَكْبَرُ', transliteration: 'Allahu Akbar', target: 99 },
          { zikrId: 'subhanallah', name: 'Subhanallah', text: 'سُبْحَانَ اللَّهِ', transliteration: 'Subhanallah', target: 50 }
        ]
      },
      {
        dayNum: 7,
        reflection: 'Barakah is not a number; it is a divine multiplication. You have completed the 7-day morning sequence! May your days overflow with focus, peace, and spiritual growth.',
        zikrs: [
          { zikrId: 'subhanallah', name: 'Subhanallah', text: 'سُبْحَانَ اللَّهِ', transliteration: 'Subhanallah', target: 33 },
          { zikrId: 'alhamdulillah', name: 'Alhamdulillah', text: 'الْحَمْدُ لِلَّهِ', transliteration: 'Alhamdulillah', target: 33 },
          { zikrId: 'allahu-akbar', name: 'Allahu Akbar', text: 'اللَّهُ أَكْبَرُ', transliteration: 'Allahu Akbar', target: 33 },
          { zikrId: 'la-ilaha', name: 'La ilaha illallah', text: 'لَا إِلَهَ إِلَّا اللَّهُ', transliteration: 'La ilaha illallah', target: 33 }
        ]
      }
    ]
  }
];

interface JourneyState {
  userProgress: { [journeyId: string]: UserJourneyProgress };
  initProgress: (userId?: string) => void;
  enrollInJourney: (journeyId: string) => void;
  leaveJourney: (journeyId: string) => void;
  incrementJourneyCount: (journeyId: string, dayNum: number, zikrId: string, targetCount: number) => void;
  completeDay: (journeyId: string, dayNum: number) => void;
  resetJourneyProgress: (journeyId: string) => void;
}

export const useJourneyStore = create<JourneyState>((set, get) => ({
  userProgress: {},

  initProgress: async (userId?: string) => {
    const resolvedUserId = userId || auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_journeys_v1_${resolvedUserId}`;
    try {
      const saved = localStorage.getItem(localKey);
      if (saved) {
        set({ userProgress: JSON.parse(saved) });
      } else {
        set({ userProgress: {} });
      }
    } catch (e) {
      console.error('Failed to parse journey progress:', e);
      set({ userProgress: {} });
    }

    // Next, if we are authenticated, fetch from Firestore to update or merge!
    if (resolvedUserId !== 'default_user') {
      try {
        const path = `users/${resolvedUserId}/journey_progress`;
        const colRef = collection(db, path);
        const snapshot = await getDocs(colRef);
        const firestoreProgress: { [journeyId: string]: UserJourneyProgress } = {};
        
        snapshot.forEach((doc) => {
          firestoreProgress[doc.id] = doc.data() as UserJourneyProgress;
        });

        // Merge Firestore and local progress
        const merged = { ...get().userProgress };
        let changed = false;

        Object.keys(firestoreProgress).forEach((journeyId) => {
          const fsProg = firestoreProgress[journeyId];
          const localProg = merged[journeyId];

          if (!localProg) {
            merged[journeyId] = fsProg;
            changed = true;
          } else {
            const fsCompletedCount = fsProg.completedDays?.length || 0;
            const localCompletedCount = localProg.completedDays?.length || 0;
            
            if (fsCompletedCount > localCompletedCount || fsProg.currentDay > localProg.currentDay) {
              merged[journeyId] = fsProg;
              changed = true;
            } else if (localCompletedCount > fsCompletedCount || localProg.currentDay > fsProg.currentDay) {
              // Local is ahead, write Local back to Firestore
              setDoc(doc(db, `users/${resolvedUserId}/journey_progress`, journeyId), localProg).catch(err => {
                console.error("Failed to upload local progress to Firestore:", err);
              });
            } else {
              // Same day. Let's merge specific counts
              const fsZikrProgress = fsProg.progress || {};
              const localZikrProgress = localProg.progress || {};
              let subChanged = false;

              Object.keys(fsZikrProgress).forEach((dayStr) => {
                const dNum = parseInt(dayStr);
                const fsDay = fsZikrProgress[dNum] || {};
                const localDay = localZikrProgress[dNum] || {};

                Object.keys(fsDay).forEach((zikrId) => {
                  const fsVal = fsDay[zikrId] || 0;
                  const localVal = localDay[zikrId] || 0;
                  if (fsVal > localVal) {
                    localDay[zikrId] = fsVal;
                    subChanged = true;
                  }
                });
              });

              if (subChanged) {
                merged[journeyId] = {
                  ...localProg,
                  progress: {
                    ...localProg.progress,
                    ...localZikrProgress
                  }
                };
                changed = true;
              }
            }
          }
        });

        // If Local has any journeys NOT in Firestore, upload them!
        Object.keys(merged).forEach((journeyId) => {
          if (!firestoreProgress[journeyId]) {
            setDoc(doc(db, `users/${resolvedUserId}/journey_progress`, journeyId), merged[journeyId]).catch(err => {
              console.error("Failed to upload new local journey progress to Firestore:", err);
            });
          }
        });

        if (changed) {
          set({ userProgress: merged });
          localStorage.setItem(localKey, JSON.stringify(merged));
        }
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.LIST, `users/${resolvedUserId}/journey_progress`);
        } catch (e) {
          console.error("Firestore sync error:", e);
        }
      }
    }
  },

  enrollInJourney: (journeyId: string) => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_journeys_v1_${userId}`;
    const current = { ...get().userProgress };

    if (!current[journeyId]) {
      current[journeyId] = {
        journeyId,
        currentDay: 1,
        completedDays: [],
        enrolledAt: new Date().toISOString(),
        progress: {}
      };
      set({ userProgress: current });
      localStorage.setItem(localKey, JSON.stringify(current));

      if (userId !== 'default_user') {
        setDoc(doc(db, `users/${userId}/journey_progress`, journeyId), current[journeyId]).catch(err => {
          try {
            handleFirestoreError(err, OperationType.WRITE, `users/${userId}/journey_progress/${journeyId}`);
          } catch (e) {
            console.error(e);
          }
        });
      }
    }
  },

  leaveJourney: (journeyId: string) => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_journeys_v1_${userId}`;
    const current = { ...get().userProgress };

    if (current[journeyId]) {
      delete current[journeyId];
      set({ userProgress: current });
      localStorage.setItem(localKey, JSON.stringify(current));

      if (userId !== 'default_user') {
        deleteDoc(doc(db, `users/${userId}/journey_progress`, journeyId)).catch(err => {
          try {
            handleFirestoreError(err, OperationType.DELETE, `users/${userId}/journey_progress/${journeyId}`);
          } catch (e) {
            console.error(e);
          }
        });
      }
    }
  },

  incrementJourneyCount: (journeyId: string, dayNum: number, zikrId: string, targetCount: number) => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_journeys_v1_${userId}`;
    const current = { ...get().userProgress };

    if (current[journeyId]) {
      const journeyProg = { ...current[journeyId] };
      const dayProg = { ...(journeyProg.progress[dayNum] || {}) };
      
      const newCount = (dayProg[zikrId] || 0) + 1;
      dayProg[zikrId] = newCount;
      
      journeyProg.progress = {
        ...journeyProg.progress,
        [dayNum]: dayProg
      };
      
      current[journeyId] = journeyProg;
      set({ userProgress: current });
      localStorage.setItem(localKey, JSON.stringify(current));

      if (userId !== 'default_user') {
        setDoc(doc(db, `users/${userId}/journey_progress`, journeyId), journeyProg).catch(err => {
          try {
            handleFirestoreError(err, OperationType.WRITE, `users/${userId}/journey_progress/${journeyId}`);
          } catch (e) {
            console.error(e);
          }
        });
      }

      // Auto check if all zikrs for this day have hit their targets, and trigger completeDay if so!
      const journeyDef = PREDEFINED_JOURNEYS.find(j => j.id === journeyId);
      const dayDef = journeyDef?.days.find(d => d.dayNum === dayNum);
      if (dayDef) {
        const isAllDone = dayDef.zikrs.every(z => (dayProg[z.zikrId] || 0) >= z.target);
        if (isAllDone && !journeyProg.completedDays.includes(dayNum)) {
          get().completeDay(journeyId, dayNum);
        }
      }
    }
  },

  completeDay: (journeyId: string, dayNum: number) => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_journeys_v1_${userId}`;
    const current = { ...get().userProgress };

    if (current[journeyId]) {
      const journeyProg = { ...current[journeyId] };
      if (!journeyProg.completedDays.includes(dayNum)) {
        journeyProg.completedDays = [...journeyProg.completedDays, dayNum].sort((a, b) => a - b);
        
        // Advance currentDay if we completed the current day, up to the max days
        const journeyDef = PREDEFINED_JOURNEYS.find(j => j.id === journeyId);
        const maxDays = journeyDef?.durationDays || 7;
        
        if (dayNum === journeyProg.currentDay && journeyProg.currentDay < maxDays) {
          journeyProg.currentDay = journeyProg.currentDay + 1;
        }

        current[journeyId] = journeyProg;
        set({ userProgress: current });
        localStorage.setItem(localKey, JSON.stringify(current));

        if (userId !== 'default_user') {
          setDoc(doc(db, `users/${userId}/journey_progress`, journeyId), journeyProg).catch(err => {
            try {
              handleFirestoreError(err, OperationType.WRITE, `users/${userId}/journey_progress/${journeyId}`);
            } catch (e) {
              console.error(e);
            }
          });
        }
      }
    }
  },

  resetJourneyProgress: (journeyId: string) => {
    const userId = auth.currentUser?.uid || 'default_user';
    const localKey = `barakah_local_journeys_v1_${userId}`;
    const current = { ...get().userProgress };

    if (current[journeyId]) {
      current[journeyId] = {
        journeyId,
        currentDay: 1,
        completedDays: [],
        enrolledAt: new Date().toISOString(),
        progress: {}
      };
      set({ userProgress: current });
      localStorage.setItem(localKey, JSON.stringify(current));

      if (userId !== 'default_user') {
        setDoc(doc(db, `users/${userId}/journey_progress`, journeyId), current[journeyId]).catch(err => {
          try {
            handleFirestoreError(err, OperationType.WRITE, `users/${userId}/journey_progress/${journeyId}`);
          } catch (e) {
            console.error(e);
          }
        });
      }
    }
  }
}));
