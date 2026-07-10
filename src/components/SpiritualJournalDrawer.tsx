import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Plus, 
  Trash2, 
  BookOpen, 
  Search, 
  Calendar, 
  Sparkles, 
  FileText,
  AlertCircle,
  Heart,
  Activity,
  TrendingUp,
  Compass,
  Shield,
  Sun,
  Moon,
  Info
} from 'lucide-react';
import { useJournalStore, JournalEntry } from '../store/useJournalStore';
import { useMoodStore, MoodLog } from '../store/useMoodStore';
import { cn } from '../lib/utils';
import { PRE_MOODS, POST_MOODS } from './MoodCheckInModal';

interface SpiritualJournalDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SpiritualJournalDrawer: React.FC<SpiritualJournalDrawerProps> = ({ isOpen, onClose }) => {
  const {
    entries,
    addEntry,
    updateEntry,
    deleteEntry,
    loading
  } = useJournalStore();

  const { logs, initLogs } = useMoodStore();

  const [activeTab, setActiveTab] = useState<'diary' | 'mood_map'>('diary');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Initialize mood logs and journal entries when drawer is opened
  useEffect(() => {
    if (isOpen) {
      initLogs();
      setSelectedId(null);
      setEditTitle('');
      setEditContent('');
    }
  }, [isOpen, initLogs]);

  // Load selected entry into editor or reset to empty
  useEffect(() => {
    if (selectedId) {
      const entry = entries.find(e => e.id === selectedId);
      if (entry) {
        setEditTitle(entry.title);
        setEditContent(entry.content);
      }
    } else {
      setEditTitle('');
      setEditContent('');
    }
  }, [selectedId, entries]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handleCreateNew = () => {
    setSelectedId(null);
    setEditTitle('');
    setEditContent('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editContent.trim()) {
      showToast('Reflection content cannot be empty.');
      return;
    }

    setIsSubmitting(true);
    try {
      const title = editTitle.trim() || `Reflection on ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      if (selectedId) {
        await updateEntry(selectedId, title, editContent);
        showToast('Reflection updated successfully ✨');
      } else {
        const newId = await addEntry(title, editContent);
        showToast('Reflection saved successfully ✨');
        if (newId) {
          setSelectedId(newId);
        }
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to save reflection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setConfirmDeleteId(id);
  };

  const handleCancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
  };

  const handleConfirmDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteEntry(id);
      showToast('Reflection removed 🌿');
      if (selectedId === id) {
        setSelectedId(null);
      }
      setConfirmDeleteId(null);
    } catch (err) {
      console.error(err);
      showToast('Failed to delete reflection.');
    }
  };

  // Safe formatting for Firestore Timestamp
  const formatEntryDate = (createdAt: any) => {
    if (!createdAt) return 'Just now';
    let date: Date;
    if (typeof createdAt.toDate === 'function') {
      date = createdAt.toDate();
    } else if (createdAt.seconds) {
      date = new Date(createdAt.seconds * 1000);
    } else {
      date = new Date(createdAt);
    }
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Search filtering for journal entries
  const filteredEntries = entries.filter(entry => 
    entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const wordCount = editContent.trim() ? editContent.trim().split(/\s+/).length : 0;

  // Prompts list
  const reflectionPrompts = [
    "What am I most grateful to the Creator for today?",
    "Where did I experience a moment of spiritual peace or focus?",
    "What is an area of my character I want to improve tomorrow with Divine assistance?",
    "Reflect on a Dua, verse, or Zikr that touched my heart today."
  ];

  // Helper to format timestamps for Mood Logs
  const formatLogTime = (timeStr: string) => {
    const d = new Date(timeStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Compile correlation stats
  const getCorrelationStats = () => {
    if (logs.length === 0) return null;

    // We want to map preMood -> { zikrName: { postMoodDistribution: { [postMood]: count }, totalSessions: number } }
    const mapping: { [pre: string]: { [zikr: string]: { total: number; improved: number; finalMoods: { [post: string]: number } } } } = {};

    // Negative mood starting keys
    const negativeStartingMoods = ['Anxious', 'Overwhelmed', 'Tired'];
    // Positive mood ending keys
    const positiveEndingMoods = ['Peaceful', 'Energized', 'Connected', 'Calm'];

    logs.forEach((log) => {
      const pre = log.preMood;
      const zikr = log.zikrName;
      const post = log.postMood;

      if (!mapping[pre]) {
        mapping[pre] = {};
      }
      if (!mapping[pre][zikr]) {
        mapping[pre][zikr] = { total: 0, improved: 0, finalMoods: {} };
      }

      mapping[pre][zikr].total += 1;
      
      // Determine if transitioned to a positive/tranquil state
      const isImprovement = positiveEndingMoods.includes(post) || 
        (pre === 'Anxious' && (post === 'Calm' || post === 'Peaceful')) ||
        (pre === 'Overwhelmed' && (post === 'Calm' || post === 'Peaceful' || post === 'Still')) ||
        (pre === 'Tired' && (post === 'Energized' || post === 'Calm')) ||
        (pre === 'Grateful' && (post === 'Connected' || post === 'Energized')) ||
        (pre === 'Hopeful' && (post === 'Connected' || post === 'Peaceful'));

      if (isImprovement) {
        mapping[pre][zikr].improved += 1;
      }

      mapping[pre][zikr].finalMoods[post] = (mapping[pre][zikr].finalMoods[post] || 0) + 1;
    });

    // Formulate descriptive cards of insights
    const insightsList: Array<{
      preMood: string;
      zikrName: string;
      preEmoji: string;
      successRate: number;
      topPostMood: string;
      topPostEmoji: string;
      totalCount: number;
    }> = [];

    Object.keys(mapping).forEach((pre) => {
      Object.keys(mapping[pre]).forEach((zikr) => {
        const stats = mapping[pre][zikr];
        const successRate = Math.round((stats.improved / stats.total) * 100);
        
        // Find top post mood
        let topPost = 'Still';
        let maxCount = 0;
        Object.keys(stats.finalMoods).forEach((p) => {
          if (stats.finalMoods[p] > maxCount) {
            maxCount = stats.finalMoods[p];
            topPost = p;
          }
        });

        const preEmoji = PRE_MOODS.find(m => m.id === pre)?.emoji || '🧠';
        const topPostEmoji = POST_MOODS.find(m => m.id === topPost)?.emoji || '😌';

        insightsList.push({
          preMood: pre,
          zikrName: zikr,
          preEmoji,
          successRate,
          topPostMood: topPost,
          topPostEmoji,
          totalCount: stats.total
        });
      });
    });

    // Sort by success rate desc
    insightsList.sort((a, b) => b.successRate - a.successRate);

    // General stats summary
    const totalCheckIns = logs.length;
    
    // Find most frequent starting mood
    const preCount: { [key: string]: number } = {};
    logs.forEach(l => preCount[l.preMood] = (preCount[l.preMood] || 0) + 1);
    let topPre = 'None';
    let maxPreCount = 0;
    Object.keys(preCount).forEach(k => {
      if (preCount[k] > maxPreCount) {
        maxPreCount = preCount[k];
        topPre = k;
      }
    });
    const topPreEmoji = PRE_MOODS.find(m => m.id === topPre)?.emoji || '🧘‍♂️';

    return {
      insightsList,
      totalCheckIns,
      topPre,
      topPreEmoji,
      rawLogs: logs.slice(0, 15) // latest 15 logs
    };
  };

  const correlationStats = getCorrelationStats();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950 z-[200] backdrop-blur-sm"
          />

          {/* Drawer Container */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-[840px] max-w-[95vw] bg-slate-950/98 border-l border-white/10 z-[201] flex flex-col shadow-2xl overflow-hidden glass"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10 shrink-0 bg-slate-950">
              <div className="flex items-center gap-2.5">
                <BookOpen className="text-amber-400 animate-pulse" size={22} />
                <div>
                  <h2 className="text-base font-black tracking-widest uppercase text-white flex items-center gap-2">
                    Daily Spiritual Journal
                  </h2>
                  <p className="text-[10px] text-white/40 tracking-wider font-sans mt-0.5">
                    Chronicle your prayers, reflections, and heart-to-heart moments with the Divine.
                  </p>
                </div>
              </div>
              <button 
                onClick={onClose} 
                className="p-1 px-2.5 py-2.5 text-white/45 hover:text-white rounded-full bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Premium Tab Navigation Header */}
            <div className="flex border-b border-white/15 px-6 shrink-0 bg-slate-950/80">
              <button
                onClick={() => setActiveTab('diary')}
                className={cn(
                  "py-3.5 px-4 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 select-none",
                  activeTab === 'diary'
                    ? "border-amber-400 text-amber-300 font-extrabold"
                    : "border-transparent text-white/40 hover:text-white/80"
                )}
              >
                <BookOpen size={12} className={activeTab === 'diary' ? 'text-amber-300' : 'text-white/40'} />
                Reflections Diary
              </button>
              <button
                onClick={() => setActiveTab('mood_map')}
                className={cn(
                  "py-3.5 px-4 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 select-none",
                  activeTab === 'mood_map'
                    ? "border-[#2dd4bf] text-[#2dd4bf] font-extrabold"
                    : "border-transparent text-white/40 hover:text-white/80"
                )}
              >
                <Activity size={12} className={activeTab === 'mood_map' ? 'text-[#2dd4bf] animate-pulse' : 'text-white/40'} />
                Spiritual Healing Map
              </button>
            </div>

            {activeTab === 'diary' ? (
              /* TAB 1: REFLECTIONS DIARY */
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Sidebar: Entries List */}
                <div className="w-full md:w-72 border-r border-white/5 flex flex-col overflow-hidden bg-slate-950/40 select-none shrink-0">
                  {/* Search / Add Controls */}
                  <div className="p-4 border-b border-white/5 space-y-3 shrink-0">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 text-white/25" size={13} />
                      <input
                        type="text"
                        placeholder="Search reflections..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-amber-400/55 focus:bg-slate-950 transition-all"
                      />
                    </div>

                    <button
                      onClick={handleCreateNew}
                      className="w-full py-2 bg-gradient-to-r from-amber-500/10 to-amber-600/15 border border-amber-500/20 text-amber-300 hover:from-amber-500/15 hover:to-amber-600/25 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 hover:scale-[1.02] transition-all cursor-pointer"
                    >
                      <Plus size={11} />
                      New Reflection
                    </button>
                  </div>

                  {/* Entry List scroll */}
                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {loading ? (
                      <div className="h-20 flex items-center justify-center text-white/20 text-[10px] uppercase tracking-widest font-mono">
                        Loading Reflections...
                      </div>
                    ) : filteredEntries.length === 0 ? (
                      <div className="h-32 flex flex-col items-center justify-center text-center p-4">
                        <FileText size={20} className="text-white/10 mb-2" />
                        <p className="text-[10px] uppercase font-bold tracking-wider text-white/30">
                          {searchQuery ? "No matches found" : "No entries yet"}
                        </p>
                        <p className="text-[9px] text-white/25 mt-1 leading-relaxed max-w-[150px]">
                          {searchQuery ? "Try searching for another word." : "Write your first daily daily soul devotion on the right."}
                        </p>
                      </div>
                    ) : (
                      filteredEntries.map((item, idx) => {
                        const isActive = item.id === selectedId;
                        return (
                          <div
                            key={`${item.id}-${idx}`}
                            onClick={() => setSelectedId(item.id)}
                            className={cn(
                              "p-3 rounded-xl border text-left cursor-pointer transition-all relative overflow-hidden group",
                              isActive 
                                ? "bg-amber-400/10 border-amber-400/40 shadow-inner" 
                                : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h4 className={cn(
                                "text-xs font-bold leading-snug truncate",
                                isActive ? "text-amber-300" : "text-white/80 group-hover:text-white"
                              )}>
                                {item.title}
                              </h4>
                              {confirmDeleteId === item.id ? (
                                <div className="flex items-center gap-1.5 shrink-0 z-10" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    onClick={(e) => handleConfirmDelete(e, item.id)}
                                    className="text-red-400 hover:text-red-300 text-[9px] font-black uppercase tracking-tight transition-colors cursor-pointer"
                                    title="Confirm delete"
                                  >
                                    Yes
                                  </button>
                                  <span className="text-white/20 text-[9px]">/</span>
                                  <button
                                    onClick={(e) => handleCancelDelete(e)}
                                    className="text-white/45 hover:text-white text-[9px] font-black uppercase tracking-tight transition-colors cursor-pointer"
                                    title="Cancel delete"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={(e) => handleDeleteClick(e, item.id)}
                                  className="text-white/20 hover:text-red-400 p-0.5 rounded transition-transform scale-90 opacity-0 group-hover:opacity-100 focus:opacity-100 shrink-0 cursor-pointer"
                                  title="Delete reflection"
                                >
                                  <Trash2 size={11} />
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-[8px] font-mono uppercase tracking-tight text-white/30 mt-1">
                              <Calendar size={9} className="text-amber-400/50" />
                              <span>{formatEntryDate(item.createdAt)}</span>
                            </div>

                            <p className="text-[10px] text-white/45 leading-relaxed line-clamp-2 mt-1.5 font-sans">
                              {item.content || "Empty content"}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Main Content Area: Editor */}
                <div className="flex-1 flex flex-col bg-slate-950/20 overflow-y-auto p-6 md:p-8">
                  <form onSubmit={handleSave} className="flex-1 flex flex-col space-y-6">
                    {/* Status Headline / Title Input */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] uppercase font-mono tracking-widest text-[#2dd4bf] font-black flex items-center gap-1">
                          <Sparkles size={11} className="animate-pulse" />
                          {selectedId ? "Editing devotions" : "Drafting heart-to-heart"}
                        </label>
                        {wordCount > 0 && (
                          <span className="text-[9px] text-white/30 font-mono uppercase tracking-widest bg-white/5 px-2 py-0.5 rounded border border-white/10">
                            {wordCount} words
                          </span>
                        )}
                      </div>

                      <input
                        type="text"
                        placeholder="Title (e.g. Calm Night After Isha)"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full bg-slate-900/40 border border-white/10 focus:border-amber-400/40 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:bg-slate-900/60 font-serif font-semibold transition-all shadow-inner"
                      />
                    </div>

                    {/* Reflection Content Area */}
                    <div className="flex-1 flex flex-col space-y-2 min-h-[160px]">
                      <textarea
                        placeholder="Sit with your thoughts. Write daily blessings, prayers, trials, or insights here. Set your focus for tomorrow..."
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={10}
                        className="w-full flex-1 bg-slate-900/40 border border-white/10 focus:border-amber-400/40 rounded-xl p-4 text-xs leading-relaxed text-white/90 placeholder:text-white/20 focus:outline-none focus:bg-slate-900/60 transition-all resize-none font-sans"
                      />
                    </div>

                    {/* Helpful reflection prompts block */}
                    <div className="bg-amber-400/[0.03] border border-amber-400/10 rounded-2xl p-4 space-y-1.5 select-none text-left">
                      <span className="text-[9px] uppercase font-mono tracking-wider text-amber-300 font-bold flex items-center gap-1">
                        💡 Reflection Prompts
                      </span>
                      <ul className="space-y-1 list-disc list-inside text-[9px] text-white/45 leading-relaxed font-sans pl-1">
                        {reflectionPrompts.map((prompt, idx) => (
                          <li key={idx}>
                            <span>{prompt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Buttons */}
                    <div className="flex justify-between items-center pt-4 border-t border-white/5 shrink-0">
                      <div className="flex items-center gap-2">
                        {selectedId && (
                          <>
                            <button
                              type="button"
                              onClick={() => setSelectedId(null)}
                              className="px-3 py-2 border border-white/10 text-white/45 hover:text-white hover:bg-white/5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                            >
                              New Instead
                            </button>
                            {confirmDeleteId === selectedId ? (
                              <div className="flex items-center gap-2 bg-red-500/5 border border-red-500/20 px-2.5 py-1.5 rounded-xl">
                                <span className="text-[9px] font-mono tracking-wider text-red-400 font-bold uppercase">Confirm?</span>
                                <button
                                  type="button"
                                  onClick={(e) => handleConfirmDelete(e, selectedId)}
                                  className="px-2 py-1 bg-red-500 hover:bg-red-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleCancelDelete(e)}
                                  className="px-2 py-1 bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 rounded-lg text-[8px] font-black uppercase tracking-widest transition-colors cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => selectedId && handleDeleteClick(e, selectedId)}
                                className="px-3 py-2 border border-red-500/15 text-red-400/80 hover:text-red-400 hover:bg-red-500/10 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Trash2 size={11} />
                                Delete
                              </button>
                            )}
                          </>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting || !editContent.trim()}
                        className={cn(
                          "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow transition-all",
                          !editContent.trim()
                            ? "bg-white/5 text-white/25 border border-white/5 cursor-default"
                            : "bg-amber-400 text-slate-950 font-black hover:scale-105 hover:bg-amber-300 active:scale-95 cursor-pointer shadow-amber-400/15"
                        )}
                      >
                        {isSubmitting ? "Saving..." : selectedId ? "Update Reflection" : "Save Reflection"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            ) : (
              /* TAB 2: SPIRITUAL HEALING CORRELATION MAP */
              <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 bg-slate-950/40 text-left">
                {correlationStats ? (
                  <>
                    {/* Summary Bento Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-5 rounded-2xl border border-white/15 bg-gradient-to-b from-white/[0.04] to-white/[0.01] space-y-2">
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/30 flex items-center gap-1">
                          <Compass size={11} className="text-teal-400" />
                          Total Sessions Tracked
                        </span>
                        <div className="text-3xl font-serif text-white font-bold tracking-tight">
                          {correlationStats.totalCheckIns}
                        </div>
                        <p className="text-[9px] text-white/40">Focused emotional logs captured from active Tasbih sessions.</p>
                      </div>

                      <div className="p-5 rounded-2xl border border-[#2dd4bf]/20 bg-[#2dd4bf]/5 space-y-2">
                        <span className="text-[9px] font-black uppercase tracking-widest text-[#2dd4bf] flex items-center gap-1">
                          <TrendingUp size={11} />
                          Avg. Healing Ratio
                        </span>
                        <div className="text-3xl font-serif text-[#2dd4bf] font-bold tracking-tight">
                          {correlationStats.insightsList.length > 0 
                            ? Math.round(correlationStats.insightsList.reduce((sum, item) => sum + item.successRate, 0) / correlationStats.insightsList.length)
                            : 100
                          }%
                        </div>
                        <p className="text-[9px] text-[#2dd4bf]/60">Sustained shift from restless, anxious or tired states to tranquil calm.</p>
                      </div>

                      <div className="p-5 rounded-2xl border border-amber-400/20 bg-amber-400/5 space-y-2">
                        <span className="text-[9px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1">
                          <Activity size={11} />
                          Top Starting State
                        </span>
                        <div className="text-xl font-sans text-white font-black uppercase tracking-wider flex items-center gap-1.5 py-1">
                          <span>{correlationStats.topPreEmoji}</span>
                          <span className="truncate">{correlationStats.topPre}</span>
                        </div>
                        <p className="text-[9px] text-amber-200/50">Your most frequent state of heart when seeking divine remembrance.</p>
                      </div>
                    </div>

                    {/* Remembrance Healing Insights (Dynamic Correlation Map) */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#2dd4bf] flex items-center gap-1.5">
                        <Sparkles size={12} className="animate-spin-slow" />
                        Remembrance Healing Insights
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {correlationStats.insightsList.map((item, idx) => (
                          <div 
                            key={idx}
                            className="p-5 rounded-2xl border border-white/10 bg-slate-900/40 relative overflow-hidden group hover:border-[#2dd4bf]/40 transition-colors"
                          >
                            <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-[#2dd4bf]/5 filter blur-xl pointer-events-none" />
                            
                            <div className="flex items-start justify-between gap-4 mb-3.5">
                              <span className="text-[9px] font-mono font-black text-[#2dd4bf] uppercase bg-[#2dd4bf]/10 px-2.5 py-1 rounded-full">
                                {item.successRate}% Healing Success
                              </span>
                              <span className="text-[9px] font-mono text-white/30 uppercase tracking-widest">{item.totalCount} loops logged</span>
                            </div>

                            <p className="text-xs leading-relaxed text-white/80 font-sans">
                              When your heart is feeling <strong className="text-amber-300">{item.preEmoji} {item.preMood}</strong>, reciting <strong className="text-[#2dd4bf] font-serif font-semibold">{item.zikrName}</strong> consistently facilitates a transition to <strong className="text-teal-300">{item.topPostEmoji} {item.topPostMood}</strong>.
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Raw History logs */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white/40 flex items-center gap-1.5">
                        <Calendar size={12} />
                        Recent Heart Transition History
                      </h3>
                      <div className="border border-white/5 rounded-2xl bg-slate-950 overflow-hidden select-none">
                        <div className="divide-y divide-white/5 font-sans">
                          {correlationStats.rawLogs.map((log, logIdx) => (
                            <div key={`${log.id}-${logIdx}`} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-white/[0.02] transition-colors">
                              <div className="flex items-center gap-4 min-w-0">
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-lg" title={`Starting state: ${log.preMood}`}>{PRE_MOODS.find(m => m.id === log.preMood)?.emoji || '🥺'}</span>
                                  <span className="text-white/20">→</span>
                                  <span className="text-lg" title={`Ending state: ${log.postMood}`}>{POST_MOODS.find(m => m.id === log.postMood)?.emoji || '😌'}</span>
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-serif font-semibold text-white truncate">{log.zikrName}</div>
                                  <div className="text-[9px] font-mono text-white/40 uppercase tracking-wider mt-0.5">
                                    {log.count} counts completed
                                  </div>
                                </div>
                              </div>
                              <div className="text-[9px] font-mono text-white/30 sm:text-right shrink-0">
                                {formatLogTime(log.timestamp)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  /* EMPTY STATE / ONBOARDING GUIDE FOR MOOD MAP */
                  <div className="max-w-xl mx-auto py-8 text-center space-y-6">
                    <div className="w-16 h-16 bg-[#2dd4bf]/10 rounded-2xl flex items-center justify-center mx-auto border border-[#2dd4bf]/20 text-brand text-[#2dd4bf]">
                      <Heart size={32} className="animate-pulse" />
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-lg font-serif text-white font-medium">Your Spiritual Healing Map is Waiting</h2>
                      <p className="text-white/40 text-xs leading-relaxed max-w-sm mx-auto">
                        This emotionally intelligent companion maps how specific sacred loops systematically relieve anxiety, overwhelm, and fatigue from your heart.
                      </p>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#2dd4bf]/5 border border-[#2dd4bf]/20 text-left space-y-3.5">
                      <div className="flex items-center gap-2 text-xs font-black uppercase text-[#2dd4bf] tracking-wider select-none">
                        <Info size={14} />
                        How to get started:
                      </div>
                      <ol className="list-decimal list-inside space-y-2.5 text-[11px] text-white/70 leading-relaxed font-sans pl-1">
                        <li>Start a focus loop or Tasbih counter session from any Zikr card.</li>
                        <li>A gentle prompt will ask: <strong>"How is your heart feeling in this moment?"</strong> Select your pre-session emotional state.</li>
                        <li>Engage in focus and meditation. When finished, select how you feel on checkout.</li>
                        <li>Over multiple sessions, this panel will unlock deep, personal statistics correlating specific recitations with successful spiritual relief.</li>
                      </ol>
                    </div>

                    {/* Mockup Example Card labeled "Demo Guide" */}
                    <div className="space-y-3 pt-2">
                      <span className="text-[9px] uppercase font-mono tracking-widest text-white/20 block select-none">
                        Visualizing Your Future Map
                      </span>
                      <div className="p-5 rounded-2xl border border-white/5 bg-slate-900/20 text-left relative overflow-hidden grayscale opacity-30 select-none">
                        <span className="absolute top-3 right-3 text-[8px] font-mono font-black text-amber-400 uppercase border border-amber-400/20 bg-amber-400/5 px-2 py-0.5 rounded">
                          Sample Insight
                        </span>
                        <div className="flex items-center gap-2 mb-2 shrink-0">
                          <span className="text-sm">😔</span>
                          <span className="text-white/20">→</span>
                          <span className="text-sm">😌</span>
                          <span className="text-[9px] font-mono text-white/50 uppercase tracking-widest font-bold ml-2">Overwhelmed Relief Log</span>
                        </div>
                        <p className="text-[10px] leading-relaxed text-white/60 font-sans">
                          When your heart is feeling <strong className="text-white">Overwhelmed</strong>, reciting <strong className="text-[#2dd4bf]">Astaghfirullah</strong> loops consistently improves your reported mood to <strong className="text-white">Calm / Relief</strong> (94% success rate).
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Dynamic Toast Popup */}
            <AnimatePresence>
              {toastMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 30 }}
                  className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 border border-[#2dd4bf]/40 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 z-[99] whitespace-nowrap"
                >
                  <AlertCircle size={13} className="text-[#2dd4bf]" />
                  <span className="text-[10px] font-mono tracking-wide text-[#2dd4bf] uppercase font-bold select-none">
                    {toastMessage}
                  </span>
                  <button
                    onClick={() => setToastMessage(null)}
                    className="text-[#2dd4bf]/60 hover:text-[#2dd4bf] p-0.5 rounded hover:bg-white/5 transition-colors cursor-pointer"
                    aria-label="Close toast"
                  >
                    <X size={12} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
