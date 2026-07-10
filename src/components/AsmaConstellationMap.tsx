import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  ChevronLeft, 
  Play, 
  Volume2, 
  X, 
  Database, 
  Sparkles, 
  CheckCircle2, 
  Award, 
  Activity, 
  Info,
  Loader2,
  BookOpen
} from 'lucide-react';
import { ASMA_NAMES, CONSTELLATIONS, AsmaName, ConstellationGroup } from '../utils/asmaData';
import { useZikrStore } from '../store/useZikrStore';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { generateAsmaContemplation, playNotificationSound, generateTTS, playAudio, getAudioVolume, speakWithBrowser } from '../lib/gemini';

export default function AsmaConstellationMap() {
  const isLocalMode = useZikrStore(state => state.isLocalMode);
  const selectedVoice = useZikrStore(state => state.voice);

  // States
  const [activeConstellation, setActiveConstellation] = useState<ConstellationGroup['id'] | null>(null);
  const [selectedName, setSelectedName] = useState<AsmaName | null>(null);
  const [contemplatedIds, setContemplatedIds] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingProgress, setLoadingProgress] = useState(true);
  
  // Audio & AI States
  const [audioLoading, setAudioLoading] = useState<number | null>(null);
  const [aiLoading, setAiLoading] = useState<number | null>(null);
  const [aiReflections, setAiReflections] = useState<Record<number, string>>(() => {
    try {
      const saved = localStorage.getItem('barakah_asma_reflections');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Track user for progress loading
  const currentUserId = auth.currentUser?.uid || 'default_user';

  // Load progress on mount
  useEffect(() => {
    async function loadProgress() {
      setLoadingProgress(true);
      const localKey = `barakah_asma_progress_${currentUserId}`;
      let progressSet = new Set<number>();

      // Try local storage first
      try {
        const saved = localStorage.getItem(localKey);
        if (saved) {
          const list = JSON.parse(saved) as number[];
          progressSet = new Set(list);
        }
      } catch (e) {
        console.warn("Failed to read local asma progress:", e);
      }

      // Try Firestore if online
      if (!isLocalMode && auth.currentUser) {
        try {
          const docRef = doc(db, `users/${auth.currentUser.uid}/settings`, 'asma');
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            const data = snap.data();
            if (Array.isArray(data.contemplatedIds)) {
              // Merge with local progress
              data.contemplatedIds.forEach((id: number) => progressSet.add(id));
            }
          }
        } catch (e) {
          console.warn("Failed to fetch asma progress from Firestore:", e);
        }
      }

      setContemplatedIds(progressSet);
      setLoadingProgress(false);
    }

    loadProgress();
  }, [currentUserId, isLocalMode]);

  // Save progress helper
  const saveProgress = async (newSet: Set<number>) => {
    const localKey = `barakah_asma_progress_${currentUserId}`;
    const idList = Array.from(newSet);

    // Save to local storage
    try {
      localStorage.setItem(localKey, JSON.stringify(idList));
    } catch (e) {
      console.warn("Failed to write local asma progress:", e);
    }

    // Save to Firestore if online
    if (!isLocalMode && auth.currentUser) {
      try {
        const docRef = doc(db, `users/${auth.currentUser.uid}/settings`, 'asma');
        await setDoc(docRef, { contemplatedIds: idList, updatedAt: new Date() }, { merge: true });
      } catch (e) {
        console.warn("Failed to write asma progress to Firestore:", e);
      }
    }
  };

  // Toggle contemplated state of a Name
  const toggleContemplated = async (id: number) => {
    const newSet = new Set(contemplatedIds);
    const isIlluminating = !newSet.has(id);
    
    if (isIlluminating) {
      newSet.add(id);
      
      // Play specific beautiful sound based on active constellation
      const currentName = ASMA_NAMES.find(n => n.id === id);
      const category = currentName?.category || 'mercy';
      let sound = 'cosmic-glass';
      if (category === 'majesty') sound = 'sacred-bell';
      if (category === 'wisdom') sound = 'tibetan-bowl';
      if (category === 'power') sound = 'zen-gong';
      if (category === 'light') sound = 'minimalist-pluck';

      try {
        playNotificationSound(sound, getAudioVolume());
      } catch (e) {
        console.warn(e);
      }
    } else {
      newSet.delete(id);
    }

    setContemplatedIds(newSet);
    await saveProgress(newSet);
  };

  // Play audio recitation of the name
  const handleRecite = async (name: AsmaName) => {
    if (audioLoading === name.id) return;
    setAudioLoading(name.id);
    try {
      // Create recitation text (e.g. Ya Rahman, Ya Rahim)
      let recitationText = name.transliteration;
      if (name.transliteration.startsWith('Al-')) {
        recitationText = `Ya ${name.transliteration.substring(3)}`;
      } else if (name.transliteration.startsWith('Ar-')) {
        recitationText = `Ya ${name.transliteration.substring(3)}`;
      } else if (name.transliteration.startsWith('As-')) {
        recitationText = `Ya ${name.transliteration.substring(3)}`;
      } else if (name.transliteration.startsWith('Ash-')) {
        recitationText = `Ya ${name.transliteration.substring(4)}`;
      } else if (name.transliteration.startsWith('Az-')) {
        recitationText = `Ya ${name.transliteration.substring(3)}`;
      } else if (name.transliteration.startsWith('At-')) {
        recitationText = `Ya ${name.transliteration.substring(3)}`;
      } else if (name.transliteration.startsWith('Ad-')) {
        recitationText = `Ya ${name.transliteration.substring(3)}`;
      } else if (name.transliteration.startsWith('An-')) {
        recitationText = `Ya ${name.transliteration.substring(3)}`;
      } else if (name.transliteration.startsWith('Dhul-')) {
        recitationText = `Ya ${name.transliteration}`;
      } else {
        recitationText = `Ya ${name.transliteration}`;
      }

      // Also create beautiful Arabic recitation text for native TTS quality (e.g., يَا رَحْمَنُ)
      let arabicRecitation = name.arabic;
      if (name.arabic.startsWith('ال')) {
        arabicRecitation = `يَا ${name.arabic.substring(2)}`;
      } else {
        arabicRecitation = `يَا ${name.arabic}`;
      }

      let base64Audio = null;
      try {
        // Try generating native-sounding Arabic voice via Gemini TTS first
        base64Audio = await generateTTS(arabicRecitation, selectedVoice, 0.85);
      } catch (ttsErr) {
        console.warn("Gemini TTS generation for Arabic failed, trying transliteration:", ttsErr);
        try {
          // Fallback to English transliteration TTS in case the voice prefers Latin characters
          base64Audio = await generateTTS(recitationText, selectedVoice, 0.85);
        } catch (ttsErr2) {
          console.warn("Gemini TTS generation failed entirely:", ttsErr2);
        }
      }

      if (base64Audio) {
        await playAudio(base64Audio, 1.0);
      } else {
        // Fallback to browser speech with automatic voice & locale selection
        const hasArabicVoice = typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.getVoices().some(v => v.lang.startsWith('ar'));
        const textToSpeak = hasArabicVoice ? (name.arabic || recitationText) : recitationText;
        await speakWithBrowser(textToSpeak, 0.8).catch((speakErr) => {
          console.warn("Local speech synthesis fallback failed:", speakErr);
        });
      }
    } catch (e) {
      console.warn("Recitation audio error:", e);
    } finally {
      setAudioLoading(null);
    }
  };

  // Generate AI Contemplation via Gemini
  const handleAiContemplate = async (name: AsmaName) => {
    if (aiLoading === name.id) return;
    
    // Return cached if exists
    if (aiReflections[name.id]) return;

    setAiLoading(name.id);
    try {
      const response = await generateAsmaContemplation({
        transliteration: name.transliteration,
        arabic: name.arabic,
        translation: name.translation,
        meaning: name.meaning
      });

      const updatedReflections = {
        ...aiReflections,
        [name.id]: response
      };
      setAiReflections(updatedReflections);
      localStorage.setItem('barakah_asma_reflections', JSON.stringify(updatedReflections));
    } catch (e) {
      console.error("AI Contemplation generation failed:", e);
    } finally {
      setAiLoading(null);
    }
  };

  // Save reflections update on state change
  const clearCacheForName = (id: number) => {
    const updated = { ...aiReflections };
    delete updated[id];
    setAiReflections(updated);
    localStorage.setItem('barakah_asma_reflections', JSON.stringify(updated));
  };

  // Filter names for search query
  const filteredSearchList = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    return ASMA_NAMES.filter(
      n => n.transliteration.toLowerCase().includes(query) ||
           n.translation.toLowerCase().includes(query) ||
           n.arabic.includes(query) ||
           n.id.toString() === query
    );
  }, [searchQuery]);

  // Constellation Progress Stats
  const constellationStats = useMemo(() => {
    const stats: Record<ConstellationGroup['id'], { total: number; done: number; pct: number }> = {
      mercy: { total: 0, done: 0, pct: 0 },
      majesty: { total: 0, done: 0, pct: 0 },
      wisdom: { total: 0, done: 0, pct: 0 },
      power: { total: 0, done: 0, pct: 0 },
      light: { total: 0, done: 0, pct: 0 },
      all: { total: 99, done: contemplatedIds.size, pct: Math.round((contemplatedIds.size / 99) * 100) }
    };

    ASMA_NAMES.forEach(n => {
      stats[n.category].total++;
      if (contemplatedIds.has(n.id)) {
        stats[n.category].done++;
      }
    });

    Object.keys(stats).forEach(key => {
      const k = key as ConstellationGroup['id'];
      if (k !== 'all') {
        stats[k].pct = Math.round((stats[k].done / stats[k].total) * 100) || 0;
      }
    });

    return stats;
  }, [contemplatedIds]);

  // Overall Completion Percent
  const overallPercentage = Math.round((contemplatedIds.size / 99) * 100);

  // Group active constellation names and lines
  const activeNames = useMemo(() => {
    if (!activeConstellation) return [];
    if (activeConstellation === 'all') return ASMA_NAMES;
    return ASMA_NAMES.filter(n => n.category === activeConstellation);
  }, [activeConstellation]);

  // Calculate constellation SVG lines connecting adjacent stars
  const constellationLines = useMemo(() => {
    if (!activeConstellation || activeNames.length < 2) return [];
    const lines: { x1: number; y1: number; x2: number; y2: number; isIlluminated: boolean; color?: string }[] = [];
    
    const categoriesToDraw: ('mercy' | 'majesty' | 'wisdom' | 'power' | 'light')[] = 
      activeConstellation === 'all' 
        ? ['mercy', 'majesty', 'wisdom', 'power', 'light'] 
        : [activeConstellation as any];

    categoriesToDraw.forEach(cat => {
      const catNames = ASMA_NAMES.filter(n => n.category === cat);
      const sorted = [...catNames].sort((a, b) => a.id - b.id);
      const catColor = CONSTELLATIONS.find(c => c.id === cat)?.color;

      for (let i = 0; i < sorted.length - 1; i++) {
        const starA = sorted[i];
        const starB = sorted[i + 1];
        const illuminated = contemplatedIds.has(starA.id) && contemplatedIds.has(starB.id);

        lines.push({
          x1: starA.x,
          y1: starA.y,
          x2: starB.x,
          y2: starB.y,
          isIlluminated: illuminated,
          color: catColor
        });
      }

      // Connect the last to the first for closed loops (like majesty or light)
      if (cat === 'majesty' || cat === 'light') {
        const starFirst = sorted[0];
        const starLast = sorted[sorted.length - 1];
        const illuminated = contemplatedIds.has(starFirst.id) && contemplatedIds.has(starLast.id);
        
        lines.push({
          x1: starLast.x,
          y1: starLast.y,
          x2: starFirst.x,
          y2: starFirst.y,
          isIlluminated: illuminated,
          color: catColor
        });
      }
    });

    return lines;
  }, [activeConstellation, activeNames, contemplatedIds]);

  return (
    <div className="space-y-6 relative text-left">
      {/* Background Starfield Effect */}
      <div className="absolute inset-0 bg-radial-gradient from-slate-950 via-[#030712] to-[#020617] -m-8 pointer-events-none -z-10 overflow-hidden">
        {/* CSS-generated twinkling stars */}
        <div className="absolute top-10 left-[10%] w-0.5 h-0.5 bg-white/40 rounded-full animate-ping" style={{ animationDuration: '3s' }} />
        <div className="absolute top-36 left-[35%] w-1 h-1 bg-teal-500/30 rounded-full animate-pulse" style={{ animationDuration: '4s' }} />
        <div className="absolute top-20 right-[15%] w-0.5 h-0.5 bg-indigo-500/40 rounded-full animate-ping" style={{ animationDuration: '5s' }} />
        <div className="absolute bottom-24 left-[20%] w-1 h-1 bg-amber-500/30 rounded-full animate-pulse" style={{ animationDuration: '4.5s' }} />
        <div className="absolute bottom-16 right-[25%] w-0.5 h-0.5 bg-rose-500/30 rounded-full animate-ping" style={{ animationDuration: '3.5s' }} />
      </div>

      {/* Main Container Wrapper */}
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* LEFT COLUMN: Main view (Dashboard or Active Constellation Canvas) */}
        <div className="flex-1 space-y-6">
          
          <AnimatePresence mode="wait">
            {!activeConstellation ? (
              
              /* --- GALAXY OVERVIEW DASHBOARD --- */
              <motion.div
                key="galaxy-overview"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Header Block */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h2 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                      <Sparkles className="text-brand animate-pulse" size={24} />
                      Asma al-Husna Constellation Map
                    </h2>
                    <p className="text-xs text-white/40 font-sans mt-1">
                      Contemplate the 99 Divine Names of Allah arranged in celestial star systems.
                    </p>
                  </div>

                  {/* Universal Search Bar */}
                  <div className="relative w-full md:w-72">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search size={14} className="text-white/40" />
                    </div>
                    <input
                      type="text"
                      placeholder="Search name, meaning, number..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="block w-full pl-9 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-2xl text-xs text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-all font-sans"
                    />
                    
                    {/* Search Auto-Suggestions */}
                    <AnimatePresence>
                      {searchQuery.trim() !== '' && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute z-50 left-0 right-0 mt-2 max-h-60 overflow-y-auto glass border border-white/10 rounded-2xl shadow-2xl p-2 text-left"
                        >
                          {filteredSearchList.length === 0 ? (
                            <div className="p-3 text-[10px] text-white/40 text-center font-sans">
                              No names match your query.
                            </div>
                          ) : (
                            filteredSearchList.map(name => (
                              <button
                                key={name.id}
                                onClick={() => {
                                  setActiveConstellation(name.category);
                                  setSelectedName(name);
                                  setSearchQuery('');
                                }}
                                className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-white/5 text-left transition-colors cursor-pointer"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-mono text-white/40">#{name.id}</span>
                                    <span className="text-[11px] font-bold text-white">{name.transliteration}</span>
                                  </div>
                                  <div className="text-[9px] text-white/40 line-clamp-1 font-sans">{name.translation}</div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-sans text-brand">{name.arabic}</span>
                                  {contemplatedIds.has(name.id) && (
                                    <div className="w-2 h-2 rounded-full bg-teal-400" />
                                  )}
                                </div>
                              </button>
                            ))
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Overall Progress Indicator Panel */}
                <div className="glass p-6 rounded-3xl border border-white/10 relative overflow-hidden flex flex-col md:flex-row items-center gap-6">
                  {/* Floating Orb lights */}
                  <div className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full bg-teal-500/5 blur-[50px] pointer-events-none" />
                  <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-indigo-500/5 blur-[50px] pointer-events-none" />

                  {/* Progress Meter Ring (Simulated) */}
                  <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="56" cy="56" r="48" className="stroke-white/5 fill-none" strokeWidth="6" />
                      <circle 
                        cx="56" 
                        cy="56" 
                        r="48" 
                        className="stroke-teal-400 fill-none transition-all duration-1000 ease-out" 
                        strokeWidth="6"
                        strokeDasharray={301.6}
                        strokeDashoffset={301.6 - (301.6 * contemplatedIds.size) / 99}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-xl font-mono font-black text-white">{contemplatedIds.size}</span>
                      <span className="text-[8px] uppercase tracking-wider text-white/40 font-bold">Of 99 Illuminated</span>
                    </div>
                  </div>

                  {/* Text & Stats */}
                  <div className="flex-1 space-y-2 text-center md:text-left">
                    <div className="flex items-center justify-center md:justify-start gap-1.5">
                      <Award size={14} className="text-teal-400 animate-pulse" />
                      <span className="text-xs uppercase tracking-wider font-mono font-black text-white/90">Macro Cosmic Alignment</span>
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed font-sans max-w-xl">
                      {contemplatedIds.size === 0 
                        ? "Your map is dark. Enter a starfield constellation and contemplate each Divine Attribute to illuminate its star and draw connections of wisdom."
                        : contemplatedIds.size < 33 
                        ? "You are beginning to weave the cosmic threads of remembrance. Each illuminated star brings deep tranquility and internal healing to the spirit."
                        : contemplatedIds.size < 99
                        ? "You have illuminated a substantial portion of the divine map. Sit in peaceful silence, let the glowing lines guide your heart's contemplation."
                        : "Ma sha Allah! The entire celestial map of 99 Names of Allah is illuminated, radiating eternal light, beauty, and absolute peace in your heart."}
                    </p>
                    
                    {/* Completion rate bar */}
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[10px] font-mono text-white/40">
                        <span>Celestial Illumination Rate:</span>
                        <span className="text-teal-400 font-bold">{overallPercentage}% Complete</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-teal-500 to-indigo-500 rounded-full transition-all duration-1000"
                          style={{ width: `${overallPercentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grid of the 5 Constellations */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {CONSTELLATIONS.map((constell, index) => {
                    const stats = constellationStats[constell.id];
                    return (
                      <motion.div
                        key={constell.id}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0, transition: { delay: index * 0.08 } }}
                        className="glass relative rounded-3xl border border-white/5 p-5 hover:border-white/20 hover:shadow-2xl hover:scale-[1.01] transition-all duration-300 flex flex-col justify-between group overflow-hidden"
                      >
                        {/* Glow backdrops */}
                        <div 
                          className="absolute -right-10 -bottom-10 w-24 h-24 rounded-full blur-[40px] opacity-10 pointer-events-none group-hover:opacity-30 transition-opacity duration-500" 
                          style={{ backgroundColor: constell.color }}
                        />

                        {/* Title & Stats */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span 
                              className="text-[9px] font-mono uppercase tracking-widest font-black px-2.5 py-1 rounded-full border bg-white/[0.02]"
                              style={{ borderColor: `${constell.color}20`, color: constell.color }}
                            >
                              {constell.shapeDescription}
                            </span>
                            <span className="text-xl font-sans text-white/30 tracking-widest uppercase font-black">
                              {constell.arabicTitle}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-sm font-bold text-white group-hover:text-brand transition-colors">
                              {constell.name}
                            </h3>
                            <p className="text-[10px] text-white/40 leading-relaxed font-sans line-clamp-2">
                              {constell.description}
                            </p>
                          </div>
                        </div>

                        {/* Progress Bar & Enter Button */}
                        <div className="pt-5 space-y-3.5 mt-auto border-t border-white/5">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[9px] font-mono text-white/30">
                              <span>Stars Lit:</span>
                              <span style={{ color: constell.color }} className="font-bold">
                                {stats.done} / {stats.total} ({stats.pct}%)
                              </span>
                            </div>
                            <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                              <div 
                                className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${stats.pct}%`, backgroundColor: constell.color }}
                              />
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              setActiveConstellation(constell.id);
                              setSelectedName(null);
                            }}
                            className="w-full py-2 bg-white/5 hover:bg-white/10 group-hover:bg-white/10 border border-white/5 rounded-xl text-[10px] font-mono font-black uppercase tracking-widest text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Activity size={10} style={{ color: constell.color }} />
                            Enter Starfield
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

              </motion.div>
            ) : (
              
              /* --- ACTIVE CONSTELLATION MAP CANVAS --- */
              <motion.div
                key="active-starfield"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-4"
              >
                {/* Back & Title Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4">
                  <button
                    onClick={() => {
                      setActiveConstellation(null);
                      setSelectedName(null);
                    }}
                    className="py-1.5 px-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white font-mono text-[9px] uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <ChevronLeft size={12} />
                    Back to Galaxy Map
                  </button>

                  {/* Constellation description */}
                  {(() => {
                    const group = CONSTELLATIONS.find(c => c.id === activeConstellation)!;
                    return (
                      <div className="text-right sm:text-right flex flex-col items-start sm:items-end">
                        <span 
                          className="text-[9px] font-mono uppercase tracking-widest font-black"
                          style={{ color: group.color }}
                        >
                          {group.name}
                        </span>
                        <h3 className="text-xs text-white/50 font-sans mt-0.5">
                          Shape: <strong className="text-white">{group.shapeDescription}</strong> ({constellationStats[activeConstellation].done} of {constellationStats[activeConstellation].total} Stars Lit)
                        </h3>
                      </div>
                    );
                  })()}
                </div>

                {/* SVG STARFIELD INTERACTIVE STAGE */}
                {(() => {
                  const group = CONSTELLATIONS.find(c => c.id === activeConstellation)!;
                  return (
                    <div className="relative w-full aspect-[4/3] md:aspect-[16/10] bg-slate-950/40 rounded-3xl border border-white/10 overflow-hidden shadow-3xl select-none">
                      
                      {/* Space Atmosphere Ambient Mesh Background */}
                      <div className="absolute inset-0 pointer-events-none opacity-20 transition-all duration-1000 bg-radial-gradient" style={{
                        background: `radial-gradient(circle at 50% 50%, ${group.color}15 0%, rgba(3, 7, 18, 0) 70%)`
                      }} />

                      {/* Instructions Overlay */}
                      <div className="absolute top-4 left-4 p-2.5 rounded-xl bg-slate-950/80 border border-white/5 pointer-events-none max-w-xs text-left space-y-1">
                        <span className="text-[8px] uppercase tracking-widest text-brand font-black flex items-center gap-1">
                          <Info size={10} /> Starfield Guide
                        </span>
                        <p className="text-[8px] text-white/40 leading-normal font-sans">
                          Click any star to reveal its Name, meaning, and recite. Illuminate stars to draw glowing connection lines.
                        </p>
                      </div>

                      {/* Search in map */}
                      <div className="absolute top-4 right-4 z-10 w-44">
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Locate star..."
                            onChange={(e) => {
                              const match = activeNames.find(n => n.transliteration.toLowerCase().includes(e.target.value.toLowerCase()));
                              if (match && e.target.value.trim() !== '') {
                                setSelectedName(match);
                              }
                            }}
                            className="block w-full pl-7 pr-3 py-1.5 bg-slate-950/80 border border-white/10 rounded-xl text-[9px] text-white placeholder-white/30 focus:outline-none focus:border-teal-500 font-sans"
                          />
                          <Search size={10} className="absolute left-2.5 top-2.5 text-white/30" />
                        </div>
                      </div>

                      {/* SVG Canvas */}
                      <svg 
                        viewBox="0 0 100 100" 
                        className="w-full h-full p-4 md:p-8"
                      >
                        {/* 1. Draw Constellation connecting lines first (under stars) */}
                        <g>
                          {constellationLines.map((line, i) => (
                            <motion.line
                              key={`line-${i}`}
                              x1={line.x1}
                              y1={line.y1}
                              x2={line.x2}
                              y2={line.y2}
                              initial={{ pathLength: 0, opacity: 0 }}
                              animate={{ 
                                pathLength: 1, 
                                opacity: line.isIlluminated ? 0.9 : 0.25 
                              }}
                              transition={{ duration: 1.5, ease: "easeInOut" }}
                              stroke={line.isIlluminated ? (line.color || group.color) : 'rgba(255,255,255,0.08)'}
                              strokeWidth={line.isIlluminated ? 0.6 : 0.2}
                              strokeDasharray={line.isIlluminated ? "none" : "0.4 0.4"}
                              className={line.isIlluminated ? "filter drop-shadow-[0_0_2px_currentColor]" : ""}
                            />
                          ))}
                        </g>

                        {/* 2. Draw Stars */}
                        <g>
                          {activeNames.map((star) => {
                            const isSelected = selectedName?.id === star.id;
                            const isContemplated = contemplatedIds.has(star.id);
                            const starColor = activeConstellation === 'all'
                              ? (CONSTELLATIONS.find(c => c.id === star.category)?.color || group.color)
                              : group.color;
                            
                            return (
                              <g 
                                key={star.id} 
                                onClick={() => setSelectedName(star)}
                                className="cursor-pointer group"
                              >
                                {/* Glow backdrop on hover or selection */}
                                <circle
                                  cx={star.x}
                                  cy={star.y}
                                  r={isSelected ? 4 : isContemplated ? 2.5 : 1.5}
                                  fill={starColor}
                                  className="opacity-0 group-hover:opacity-30 transition-all duration-300 animate-pulse"
                                  style={{
                                    fill: starColor,
                                    opacity: isSelected ? 0.35 : isContemplated ? 0.15 : 0
                                  }}
                                  id={`star-glow-${star.id}`}
                                />

                                {/* Outer Ring (Illuminated vs Dusty) */}
                                <circle
                                  cx={star.x}
                                  cy={star.y}
                                  r={isSelected ? 1.6 : 1.1}
                                  fill="none"
                                  stroke={isContemplated ? starColor : 'rgba(255,255,255,0.15)'}
                                  strokeWidth={0.2}
                                  id={`star-ring-${star.id}`}
                                />

                                {/* Star Core Point */}
                                <circle
                                  cx={star.x}
                                  cy={star.y}
                                  r={isSelected ? 0.75 : isContemplated ? 0.55 : 0.4}
                                  fill={isContemplated ? '#ffffff' : starColor}
                                  className="transition-all duration-300"
                                  id={`star-core-${star.id}`}
                                />

                                {/* Glowing Flare (for illuminated stars) */}
                                {isContemplated && (
                                  <circle
                                    cx={star.x}
                                    cy={star.y}
                                    r={0.15}
                                    fill="#ffffff"
                                    className="animate-ping"
                                    style={{ animationDuration: '4s' }}
                                    id={`star-ping-${star.id}`}
                                  />
                                )}

                                {/* Floating Labels */}
                                <text
                                  x={star.x}
                                  y={star.y + 3.4}
                                  textAnchor="middle"
                                  fontSize="1.1"
                                  fill={isSelected ? '#ffffff' : isContemplated ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.25)'}
                                  fontWeight={isSelected || isContemplated ? 'bold' : 'normal'}
                                  className="font-mono transition-colors tracking-tight select-none"
                                  id={`star-label-lat-${star.id}`}
                                >
                                  {star.transliteration}
                                </text>

                                {/* Micro Arabic Script label */}
                                <text
                                  x={star.x}
                                  y={star.y - 2}
                                  textAnchor="middle"
                                  fontSize="1.3"
                                  fill={isSelected ? starColor : isContemplated ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.12)'}
                                  className="font-sans transition-colors select-none"
                                  id={`star-label-ar-${star.id}`}
                                >
                                  {star.arabic}
                                </text>
                              </g>
                            );
                          })}
                        </g>
                      </svg>
                    </div>
                  );
                })()}

              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* RIGHT COLUMN: Star Details & Contemplation Panel (Dynamic) */}
        <div className="w-full lg:w-80 shrink-0">
          <AnimatePresence mode="wait">
            {selectedName ? (
              
              /* --- SELECTED STAR DETAILS DRAW PANEL --- */
              <motion.div
                key={`detail-${selectedName.id}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="glass p-6 rounded-3xl border border-white/10 space-y-6 relative overflow-hidden text-left h-full flex flex-col justify-between"
              >
                {/* Specific constellation color highlights */}
                {(() => {
                  const group = CONSTELLATIONS.find(c => c.id === selectedName.category)!;
                  const isIlluminated = contemplatedIds.has(selectedName.id);
                  const isAudioPlaying = audioLoading === selectedName.id;
                  
                  return (
                    <>
                      {/* Atmospheric background glow */}
                      <div 
                        className="absolute -right-20 -top-20 w-44 h-44 rounded-full blur-[50px] opacity-15 pointer-events-none"
                        style={{ backgroundColor: group.color }}
                      />

                      <div className="space-y-6">
                        {/* Header with Close and ID */}
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] font-mono font-bold text-white/30 tracking-widest uppercase">
                            Star #{selectedName.id} • {group.arabicTitle} Group
                          </span>
                          <button
                            onClick={() => setSelectedName(null)}
                            className="text-white/40 hover:text-white transition-colors cursor-pointer"
                          >
                            <X size={16} />
                          </button>
                        </div>

                        {/* Elegantly styled Arabic Calligraphy Box */}
                        <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-white/[0.02] border border-white/5 relative group">
                          {/* Outer circular orbit lines */}
                          <div 
                            className="absolute inset-0 rounded-full border border-dashed opacity-10 scale-90 group-hover:scale-95 transition-transform duration-1000"
                            style={{ borderColor: group.color }}
                          />
                          <h1 
                            className="text-4xl font-black font-sans leading-none tracking-normal z-10 transition-transform group-hover:scale-105 duration-500 filter drop-shadow-md"
                            style={{ color: isIlluminated ? '#ffffff' : group.color }}
                          >
                            {selectedName.arabic}
                          </h1>
                          <span className="text-[9px] font-mono uppercase tracking-widest text-white/30 mt-3">
                            {selectedName.transliteration}
                          </span>
                        </div>

                        {/* Meaning & Details Block */}
                        <div className="space-y-2">
                          <h3 className="text-base font-black text-white leading-tight">
                            {selectedName.transliteration}
                          </h3>
                          <p className="text-xs font-semibold text-brand tracking-wide">
                            {selectedName.translation}
                          </p>
                          <p className="text-[10px] text-white/50 leading-relaxed font-sans">
                            {selectedName.meaning}
                          </p>
                        </div>

                        {/* Interactive Actions Grid */}
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
                          {/* Toggle Contemplated */}
                          <button
                            onClick={() => toggleContemplated(selectedName.id)}
                            className={`py-2 px-3 rounded-xl text-[9px] font-mono font-black uppercase tracking-widest border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                              isIlluminated 
                                ? "bg-teal-500/15 border-teal-500 text-teal-400" 
                                : "bg-white/5 border-white/5 text-white/40 hover:text-white"
                            }`}
                          >
                            <CheckCircle2 size={11} className={isIlluminated ? "animate-bounce" : ""} />
                            {isIlluminated ? "Illuminated" : "Illuminate"}
                          </button>

                          {/* TTS Audio Recite */}
                          <button
                            onClick={() => handleRecite(selectedName)}
                            className="py-2 px-3 bg-white/5 hover:bg-white/10 border border-white/5 text-white/60 hover:text-white rounded-xl text-[9px] font-mono font-black uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            {isAudioPlaying ? (
                              <Loader2 size={11} className="animate-spin text-teal-400" />
                            ) : (
                              <Volume2 size={11} />
                            )}
                            Recite Name
                          </button>
                        </div>

                        {/* AI Gemini Spiritual Contemplation Block */}
                        <div className="space-y-3 pt-4 border-t border-white/5">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-mono font-bold text-white/30 uppercase tracking-widest flex items-center gap-1">
                              <Sparkles size={10} className="text-brand" /> AI Contemplation Reflection
                            </span>
                            {aiReflections[selectedName.id] && (
                              <button
                                onClick={() => clearCacheForName(selectedName.id)}
                                className="text-[8px] font-mono text-white/30 hover:text-white"
                              >
                                Regenerate
                              </button>
                            )}
                          </div>

                          {aiLoading === selectedName.id ? (
                            /* Shimmer Skeleton Loading State */
                            <div className="space-y-2 py-2">
                              <div className="h-3 bg-white/5 rounded animate-pulse w-3/4" />
                              <div className="h-3 bg-white/5 rounded animate-pulse w-full" />
                              <div className="h-3 bg-white/5 rounded animate-pulse w-5/6" />
                              <div className="h-3 bg-white/5 rounded animate-pulse w-2/3" />
                            </div>
                          ) : aiReflections[selectedName.id] ? (
                            /* Rendered Markdown output container */
                            <div className="text-[10px] text-white/60 leading-relaxed font-sans max-h-48 overflow-y-auto pr-1 text-left space-y-2 scrollbar-thin scrollbar-thumb-white/10">
                              {aiReflections[selectedName.id].split('\n\n').map((paragraph, i) => {
                                // Simple markdown bold tags rendering
                                const isHeader = paragraph.startsWith('**') || paragraph.startsWith('1.') || paragraph.startsWith('2.') || paragraph.startsWith('3.');
                                return (
                                  <p key={i} className={isHeader ? "text-brand font-bold mt-1.5" : "text-white/60 font-sans"}>
                                    {paragraph.replace(/\*\*/g, '')}
                                  </p>
                                );
                              })}
                            </div>
                          ) : (
                            /* Prompt state to call AI */
                            <button
                              onClick={() => {
                                handleAiContemplate(selectedName);
                                if (!isIlluminated) {
                                  toggleContemplated(selectedName.id);
                                }
                              }}
                              className="w-full py-2.5 bg-gradient-to-r from-[#2dd4bf] to-brand text-slate-950 hover:opacity-90 rounded-xl text-[9px] font-mono font-black uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <BookOpen size={11} />
                              Reflect with Gemini AI
                            </button>
                          )}
                        </div>

                      </div>
                    </>
                  );
                })()}

              </motion.div>
            ) : (
              
              /* --- EMPTY NO SELECTION PANEL --- */
              <div className="glass p-6 rounded-3xl border border-white/5 space-y-4 text-center py-12 flex flex-col items-center justify-center h-full">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-2">
                  <Sparkles size={16} className="text-white/30 animate-pulse" />
                </div>
                <h3 className="text-xs font-bold text-white">No Star Selected</h3>
                <p className="text-[10px] text-white/30 leading-relaxed font-sans max-w-[180px]">
                  {activeConstellation 
                    ? "Click on any star within the active starfield to begin your spiritual meditation."
                    : "Enter a starfield or the Grand Universe to reveal the Names and trace the constellation connections."}
                </p>
              </div>

            )}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
