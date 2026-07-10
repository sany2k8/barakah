import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Heart, CheckCircle2, ArrowRight, MessageSquareCode } from 'lucide-react';
import { useMoodStore } from '../store/useMoodStore';
import { useJournalStore } from '../store/useJournalStore';
import { cn } from '../lib/utils';

export interface MoodConfig {
  id: string;
  label: string;
  emoji: string;
  colorClass: string;
}

export const PRE_MOODS: MoodConfig[] = [
  { id: 'Anxious', label: 'Anxious / Restless', emoji: '🥺', colorClass: 'from-orange-500/15 to-amber-500/15 border-orange-500/30 text-orange-300 bg-orange-500/5 hover:border-orange-500/60' },
  { id: 'Grateful', label: 'Grateful / Peaceful', emoji: '❤️', colorClass: 'from-emerald-500/15 to-teal-500/15 border-emerald-500/30 text-emerald-300 bg-emerald-500/5 hover:border-emerald-500/60' },
  { id: 'Overwhelmed', label: 'Overwhelmed / Burdened', emoji: '😔', colorClass: 'from-purple-500/15 to-indigo-500/15 border-purple-500/30 text-purple-300 bg-purple-500/5 hover:border-purple-500/60' },
  { id: 'Tired', label: 'Tired / Distracted', emoji: '😴', colorClass: 'from-blue-500/15 to-sky-500/15 border-blue-500/30 text-blue-300 bg-blue-500/5 hover:border-blue-500/60' },
  { id: 'Hopeful', label: 'Hopeful / Searching', emoji: '🤝', colorClass: 'from-teal-500/15 to-emerald-500/15 border-teal-500/30 text-teal-300 bg-teal-500/5 hover:border-teal-500/60' }
];

export const POST_MOODS: MoodConfig[] = [
  { id: 'Peaceful', label: 'Peaceful / Light', emoji: '🧘‍♂️', colorClass: 'from-teal-500/15 to-emerald-500/15 border-teal-500/30 text-teal-300 bg-teal-500/5 hover:border-teal-500/60' },
  { id: 'Energized', label: 'Energized / Clear', emoji: '☀️', colorClass: 'from-amber-500/15 to-yellow-500/15 border-amber-500/30 text-amber-300 bg-amber-500/5 hover:border-amber-500/60' },
  { id: 'Connected', label: 'Connected / Hopeful', emoji: '🤝', colorClass: 'from-rose-500/15 to-pink-500/15 border-rose-500/30 text-rose-300 bg-rose-500/5 hover:border-rose-500/60' },
  { id: 'Calm', label: 'Calm / Relief', emoji: '😌', colorClass: 'from-cyan-500/15 to-blue-500/15 border-cyan-500/30 text-cyan-300 bg-cyan-500/5 hover:border-cyan-500/60' },
  { id: 'Still', label: 'Still / Neutral', emoji: '😐', colorClass: 'from-slate-500/15 to-gray-500/15 border-slate-500/30 text-slate-300 bg-slate-500/5 hover:border-slate-500/60' }
];

interface MoodCheckInModalProps {
  isOpen: boolean;
  zikrId: string;
  zikrName: string;
  mode: 'pre' | 'post'; // Pre-session or Post-session check-in
  sessionCount?: number; // Taps count for post-session
  onClose: () => void;
  onProceed: (selectedMood: string) => void; // Triggered when mood is chosen and confirmed
}

export const MoodCheckInModal: React.FC<MoodCheckInModalProps> = ({
  isOpen,
  zikrId,
  zikrName,
  mode,
  sessionCount = 0,
  onClose,
  onProceed
}) => {
  const [selectedMoodId, setSelectedMoodId] = useState<string | null>(null);
  const [journalText, setJournalText] = useState('');
  const [isSavingJournal, setIsSavingJournal] = useState(false);
  const [journalSaved, setJournalSaved] = useState(false);

  const addEntry = useJournalStore((state) => state.addEntry);
  const addMoodLog = useMoodStore((state) => state.addMoodLog);

  const moodsList = mode === 'pre' ? PRE_MOODS : POST_MOODS;

  const handleConfirm = async () => {
    if (!selectedMoodId) return;

    if (mode === 'pre') {
      onProceed(selectedMoodId);
    } else {
      // In post mode, save the mood log first
      const preMoodSelected = sessionStorage.getItem('barakah_temp_pre_mood') || 'Neutral';
      addMoodLog(zikrId, zikrName, preMoodSelected, selectedMoodId, sessionCount);

      // Save journal if user entered text
      if (journalText.trim()) {
        setIsSavingJournal(true);
        try {
          const title = `Insight: ${zikrName} loop`;
          const content = `Recited "${zikrName}" focus session for ${sessionCount} tasbih counts.\n\nHeart transition: Entered feeling [${preMoodSelected}] and left feeling [${selectedMoodId}].\n\nMy reflection:\n${journalText.trim()}`;
          await addEntry(title, content);
          setJournalSaved(true);
        } catch (e) {
          console.error("Failed to add mood entry to journal:", e);
        } finally {
          setIsSavingJournal(false);
        }
      }

      onProceed(selectedMoodId);
      // Clean up temp pre-mood storage
      sessionStorage.removeItem('barakah_temp_pre_mood');
    }
    
    // Reset state
    setSelectedMoodId(null);
    setJournalText('');
    setJournalSaved(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/90 backdrop-blur-md cursor-zoom-out"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative w-full max-w-lg bg-[#0b0f19] border border-white/10 rounded-[2rem] p-6 md:p-8 shadow-2xl overflow-hidden glass z-10"
          >
            {/* Subtle glow background */}
            <div className="absolute -top-12 -left-12 w-32 h-32 rounded-full bg-[#2dd4bf]/5 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 w-32 h-32 rounded-full bg-amber-400/5 blur-3xl pointer-events-none" />

            <div className="text-center space-y-6 relative z-10">
              {/* Icon */}
              <div className="w-14 h-14 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center mx-auto text-brand">
                <Heart size={24} className="animate-pulse text-[#2dd4bf]" />
              </div>

              {/* Headings */}
              <div className="space-y-1.5">
                <span className="text-[8px] uppercase tracking-[0.25em] font-extrabold text-[#2dd4bf]/80 bg-brand/10 px-2.5 py-0.5 rounded-full">
                  Spiritual Mood Check-In
                </span>
                <h2 className="text-lg font-serif text-white font-semibold">
                  {mode === 'pre' 
                    ? "How is your heart feeling in this moment?" 
                    : "Focus complete. How does your heart feel now?"
                  }
                </h2>
                <p className="text-[10px] text-white/40 max-w-xs mx-auto">
                  {mode === 'pre'
                    ? `Check in emotionally before entering your focus loop on "${zikrName}".`
                    : `We tracked ${sessionCount} tasbih taps. Register your emotional shifts to update your Spiritual Healing Map.`
                  }
                </p>
              </div>

              {/* Mood Selection List */}
              <div className="grid grid-cols-1 gap-2 max-w-sm mx-auto">
                {moodsList.map((mood) => {
                  const isSelected = selectedMoodId === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => setSelectedMoodId(mood.id)}
                      className={cn(
                        "w-full px-4 py-3 rounded-xl border text-left transition-all flex items-center justify-between select-none cursor-pointer group",
                        mood.colorClass,
                        isSelected ? "scale-[1.02] ring-1 ring-brand/30 font-extrabold border-brand/80" : "opacity-70 hover:opacity-100"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]">{mood.emoji}</span>
                        <span className="text-xs font-semibold tracking-wide font-sans">{mood.label}</span>
                      </div>
                      {isSelected ? (
                        <CheckCircle2 size={14} className="text-brand text-[#2dd4bf] animate-bounce-slow" />
                      ) : (
                        <div className="w-3.5 h-3.5 rounded-full border border-white/10 group-hover:border-white/30" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Journal integration box (ONLY shown for POST mood check-in) */}
              {mode === 'post' && selectedMoodId && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-2.5 text-left border-t border-white/5 pt-4 max-w-sm mx-auto"
                >
                  <label className="text-[9px] uppercase tracking-wider text-amber-300 font-bold flex items-center gap-1">
                    <MessageSquareCode size={11} />
                    Optional: Add short reflection to Journal
                  </label>
                  <textarea
                    placeholder="E.g., I felt an immediate release of chest tightness. Finding solace in Al-Wakeel."
                    value={journalText}
                    onChange={(e) => setJournalText(e.target.value)}
                    rows={2}
                    className="w-full bg-slate-900/60 border border-white/10 focus:border-amber-400/40 rounded-xl p-3 text-xs leading-relaxed text-white/90 placeholder:text-white/20 focus:outline-none focus:bg-slate-900 transition-all resize-none font-sans"
                    disabled={journalSaved}
                  />
                  {journalSaved && (
                    <div className="text-[9px] font-mono text-emerald-400 uppercase tracking-widest font-black flex items-center gap-1">
                      ✓ Reflection auto-logged to your Daily Spiritual Journal!
                    </div>
                  )}
                </motion.div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2 max-w-sm mx-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-white/50 hover:text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={!selectedMoodId || isSavingJournal}
                  className={cn(
                    "flex-1 py-3 text-slate-950 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer",
                    selectedMoodId 
                      ? "bg-gradient-to-r from-[#2dd4bf] to-brand hover:scale-105 shadow-lg shadow-[#2dd4bf]/10 active:scale-95" 
                      : "bg-white/5 text-white/25 border border-white/5 cursor-not-allowed"
                  )}
                >
                  <span>{mode === 'pre' ? "Begin Session" : "Complete & Log"}</span>
                  <ArrowRight size={11} className="text-slate-950" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
