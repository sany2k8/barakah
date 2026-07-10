import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, SkipBack, SkipForward, X, Sparkles, Compass, Wind, RotateCcw, Plus, Minus, Search } from 'lucide-react';
import { Zikr } from '../store/useZikrStore';
import { cn } from '../lib/utils';

interface RecitationTheatreProps {
  isOpen: boolean;
  onClose: () => void;
  zikr: Zikr | null;
  isPaused: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  todayCount: number;
  onIncrementCount: () => void;
  onDecrementCount: () => void;
  onResetCount: () => void;
  zikrs?: Zikr[];
  onSelectZikr?: (zikr: Zikr) => void;
  isPlayingAll?: boolean;
  onTogglePlayAll?: () => void;
  onUpdateTargetCount?: (count: number) => void;
}

const getTagStyles = (tag: string) => {
  const t = tag.toUpperCase();
  if (t === 'PEACE' || t === 'CALM' || t === 'SERENITY') return 'text-sky-300 border-sky-500/20 bg-sky-500/5';
  if (t === 'MERCY' || t === 'COMPASSION' || t === 'LOVE') return 'text-teal-300 border-teal-500/20 bg-teal-500/5';
  if (t === 'FORGIVENESS' || t === 'CLEANSING' || t === 'REPENT') return 'text-amber-300 border-amber-500/20 bg-amber-500/5';
  if (t === 'GLORY' || t === 'PRAISE' || t === 'MAJESTY') return 'text-rose-300 border-rose-500/20 bg-rose-500/5';
  if (t === 'PROTECTION' || t === 'SHIELD' || t === 'SAFETY') return 'text-purple-300 border-purple-500/20 bg-purple-500/5';
  if (t === 'LIGHT' || t === 'ILLUMINATION' || t === 'GUIDANCE') return 'text-emerald-300 border-emerald-500/20 bg-emerald-500/5';
  return 'text-white/40 border-white/5 bg-white/5';
};

export const RecitationTheatre: React.FC<RecitationTheatreProps> = ({
  isOpen,
  onClose,
  zikr,
  isPaused,
  onTogglePlay,
  onNext,
  onPrev,
  todayCount,
  onIncrementCount,
  onDecrementCount,
  onResetCount,
  zikrs = [],
  onSelectZikr,
  isPlayingAll = false,
  onTogglePlayAll,
  onUpdateTargetCount
}) => {
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');
  const [showSelector, setShowSelector] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');

  const allTags = React.useMemo(() => {
    const tagsSet = new Set<string>();
    zikrs.forEach(z => {
      if (z.tags) {
        z.tags.forEach(t => {
          if (t && t.trim() !== '') {
            tagsSet.add(t.trim().toUpperCase());
          }
        });
      }
    });
    return Array.from(tagsSet).sort();
  }, [zikrs]);

  const filteredItems = React.useMemo(() => {
    return zikrs.filter(z => {
      const matchesSearch = 
        z.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        z.translation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (z.transliteration && z.transliteration.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesTag = selectedTag === 'all' || 
        (z.tags && z.tags.map(t => t.toUpperCase()).includes(selectedTag));
      
      return matchesSearch && matchesTag;
    });
  }, [zikrs, searchQuery, selectedTag]);

  // Handle breathing sequence cycle (4s Inhale, 2s Hold, 4s Exhale, 2s Rest)
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      setBreathPhase(current => {
        switch (current) {
          case 'Inhale': return 'Hold';
          case 'Hold': return 'Exhale';
          case 'Exhale': return 'Rest';
          case 'Rest': default: return 'Inhale';
        }
      });
    }, 3000); // changes phase every 3 seconds for tranquil, easy paced guidance

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!zikr) return null;

  const targetCount = zikr.targetCount && zikr.targetCount > 0 ? zikr.targetCount : 33;
  const isReached = todayCount >= targetCount;
  const progressPercent = Math.min(100, (todayCount / targetCount) * 100);

  const isLongText = zikr.text.length > 25 || (zikr.transliteration?.length || 0) > 40;
  const isVeryLongText = zikr.text.length > 40 || (zikr.transliteration?.length || 0) > 70;

  const textSizeClass = isVeryLongText
    ? "text-3xl sm:text-4xl md:text-5xl lg:text-[2.75rem] leading-snug"
    : isLongText
      ? "text-4xl sm:text-5xl md:text-6xl lg:text-[3.75rem] leading-normal"
      : "text-5xl sm:text-6xl md:text-7xl lg:text-8xl leading-relaxed";

  const transliterationSizeClass = isVeryLongText
    ? "text-sm sm:text-base md:text-lg mt-3"
    : isLongText
      ? "text-base sm:text-lg md:text-xl mt-4"
      : "text-lg sm:text-xl md:text-2xl mt-6";

  const translationSizeClass = isVeryLongText
    ? "text-xs sm:text-sm md:text-base mt-2"
    : isLongText
      ? "text-xs sm:text-sm md:text-base mt-3"
      : "text-sm sm:text-base md:text-lg mt-4";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex flex-col justify-between p-4 sm:p-6 md:p-8 overflow-hidden bg-gradient-to-br from-[#040612] via-[#080d24] to-[#02040c]"
        >
          {/* Animated Ambient Backdrop Layer */}
          <div className="absolute inset-0 z-0">
            {zikr.imageBackdrop ? (
              <motion.img
                src={zikr.imageBackdrop}
                alt="Ambient Focus backdrop artwork"
                className="w-full h-full object-cover opacity-85 filter brightness-[0.7] contrast-[1.05] scale-105"
                animate={{
                  scale: [1, 1.04, 1],
                  rotate: [0, 0.2, -0.2, 0]
                }}
                transition={{
                  duration: 25,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
                referrerPolicy="no-referrer"
              />
            ) : (
              // Fallback deep nebulous space visual
              <div className="absolute inset-0 bg-radial-[circle_at_center,_var(--tw-gradient-stops)] from-[#1e293b]/20 via-[#030712] to-[#02040a] animate-pulse duration-[8000s]" />
            )}
            
            {/* Ambient Cosmic Lights */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-brand/10 blur-[120px] mix-blend-screen animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 w-9a h-9a rounded-full bg-[#a855f7]/5 blur-[120px] mix-blend-screen animate-pulse duration-5000" />
            
            {/* Soft Vignette Overlay: preserves readability (darker at bottom/edges) while center sparkles */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#040716]/30 via-transparent to-[#020409]/90" />
            <div className="absolute inset-x-0 bottom-0 h-96 bg-gradient-to-t from-[#020409] to-transparent" />
          </div>

          {/* Top Actions Row */}
          <header className="z-10 flex items-center justify-between gap-4 w-full">
            <div className="flex items-center gap-3 min-w-0">
              <Compass className="text-brand animate-spin-slow w-5 h-5 flex-shrink-0" />
              <div className="text-left hidden sm:block">
                <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#2dd4bf] block">
                  FOCUS SESSIONS
                </span>
                <span className="text-xs text-white/50">
                  Nurul Immersive Theatre
                </span>
              </div>
            </div>

            {/* Interactive Zikr Selector Button in the Center */}
            {zikrs.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setShowSelector(true)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] border border-white/15 hover:border-brand/40 hover:bg-white/[0.08] text-white hover:text-brand transition-all flex items-center gap-2 text-xs font-semibold tracking-wide shadow-md select-none group"
                  title="Choose what Zikr to play/focus on"
                >
                  <Compass size={13} className="text-brand animate-pulse-slow font-bold" />
                  <span className="truncate max-w-[120px] sm:max-w-xs md:max-w-md font-sans">
                    Focus Target: <span className="text-brand font-extrabold italic">"{zikr?.text}"</span>
                  </span>
                  <span className="text-[9px] text-white/30 group-hover:text-brand select-none">▾</span>
                </button>
              </div>
            )}

            {/* Indicators and Close button */}
            <div className="flex items-center gap-3 flex-shrink-0">
              {/* Indicator of customized dynamic artwork */}
              {zikr.imageBackdrop && (
                <div className="px-3.5 py-1.5 rounded-full border border-purple-500/10 bg-purple-500/5 backdrop-blur-md flex items-center gap-2 max-lg:hidden">
                  <Sparkles size={11} className="text-[#c084fc] animate-pulse" />
                  <span className="text-[9px] font-bold uppercase tracking-wider text-[#d8b4fe]">
                    AI Backplate active
                  </span>
                </div>
              )}

              <button
                onClick={onClose}
                className="p-3.5 text-white/40 hover:text-white bg-white/[0.03] border border-white/5 hover:border-white/10 hover:bg-white/10 rounded-full transition-all duration-300"
                title="Return to Main Panel"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          {/* Interactive Zikr Selection Overlay Dialog Container */}
          <AnimatePresence>
            {showSelector && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 bg-[#040612]/98 backdrop-blur-xl p-4 sm:p-8 md:p-12 flex flex-col justify-start"
              >
                <div className="max-w-3xl w-full mx-auto flex flex-col h-full">
                  {/* Selector Header */}
                  <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6 shrink-0">
                    <div>
                      <h2 className="text-lg font-black uppercase tracking-widest text-[#2dd4bf] flex items-center gap-2.5 font-sans">
                        <Compass className="animate-spin-slow text-brand" size={20} />
                        Select Focus Recitation
                      </h2>
                      <p className="text-xs text-white/40 mt-1">
                        Choose a specific Zikr or filter by category to practice
                      </p>
                    </div>
                    <button
                      onClick={() => setShowSelector(false)}
                      className="p-2.5 text-white/40 hover:text-white bg-white/[0.03] border border-white/10 hover:border-white/20 hover:bg-white/10 rounded-full transition-all"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Search and Category filters */}
                  <div className="space-y-4 shrink-0 mb-6">
                    {/* Search Field */}
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" size={16} />
                      <input
                        type="text"
                        placeholder="Search for Zikrs by Arabic text, translation or transliteration..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-white/[0.02] border border-white/10 focus:border-brand/50 focus:bg-white/[0.05] rounded-xl pl-12 pr-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-all font-sans"
                        autoFocus
                      />
                    </div>

                    {/* Filter Pills of Tags/Categories */}
                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar scroll-smooth">
                      <button
                        onClick={() => setSelectedTag('all')}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all whitespace-nowrap border shrink-0 font-sans",
                          selectedTag === 'all'
                            ? "bg-brand text-slate-950 border-brand font-black"
                            : "bg-white/[0.02] text-white/50 border-white/5 hover:border-white/30 hover:text-white"
                        )}
                      >
                        All Types
                      </button>
                      {allTags.map(tag => (
                        <button
                          key={tag}
                          onClick={() => setSelectedTag(tag)}
                          className={cn(
                            "px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all whitespace-nowrap border shrink-0 font-sans",
                            selectedTag === tag
                              ? "bg-brand text-slate-950 border-brand font-black"
                              : "bg-white/[0.02] text-white/50 border-white/5 hover:border-white/30 hover:text-brand"
                          )}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* List of matching zikrs */}
                  <div className="flex-1 overflow-y-auto pr-1 space-y-3 pb-8 no-scrollbar">
                    {filteredItems.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredItems.map((item, idx) => {
                          const isCurrent = zikr?.id === item.id;
                          return (
                            <button
                              key={`${item.id}-${idx}`}
                              onClick={() => {
                                if (onSelectZikr) {
                                  onSelectZikr(item);
                                }
                                setShowSelector(false);
                              }}
                              className={cn(
                                "w-full text-left p-5 rounded-2xl border transition-all relative group flex flex-col justify-between overflow-hidden",
                                isCurrent
                                  ? "bg-[#091535]/80 border-brand/50 shadow-[0_0_20px_rgba(45,212,191,0.15)]"
                                  : "bg-white/[0.015] border-white/5 hover:border-brand/35 hover:bg-white/[0.04] hover:shadow-lg"
                              )}
                            >
                              {/* Background glow for current */}
                              {isCurrent && (
                                <div className="absolute top-0 right-0 w-20 h-20 bg-brand/10 rounded-full blur-xl pointer-events-none" />
                              )}

                              <div className="space-y-3 w-full">
                                <div className="flex justify-between items-start gap-4">
                                  {/* Tags */}
                                  <div className="flex flex-wrap gap-1">
                                    {item.tags?.map((t, tIdx) => (
                                      <span
                                        key={`${t}-${tIdx}`}
                                        className={cn(
                                          "px-2 py-0.5 rounded text-[7px] font-black uppercase tracking-wider border font-sans",
                                          getTagStyles(t)
                                        )}
                                      >
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                  
                                  {/* Current label */}
                                  {isCurrent && (
                                    <span className="text-[7.5px] font-black tracking-widest text-brand border border-brand/30 bg-brand/10 px-2 py-0.5 rounded uppercase shrink-0 font-sans">
                                      Active Focus
                                    </span>
                                  )}
                                </div>

                                {/* Arabic Text */}
                                <div className="text-xl font-serif text-white leading-normal font-semibold text-right py-1">
                                  {item.text}
                                </div>

                                {/* Transliteration */}
                                {item.transliteration && (
                                  <div className="text-[10px] text-amber-200/90 font-medium italic line-clamp-2 font-sans">
                                    "{item.transliteration}"
                                  </div>
                                )}

                                {/* Translation */}
                                <div className="text-[10px] text-white/50 leading-relaxed line-clamp-2 font-sans">
                                  {item.translation}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-12 border border-dashed border-white/10 rounded-2xl">
                        <p className="text-xs text-white/30 italic font-sans animate-pulse">No matching cards found for this type / query.</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Central Contemplative Stage */}
          <main className="z-10 flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto my-4 md:my-6 text-center relative w-full min-h-0 overflow-y-auto no-scrollbar">
            {/* Interactive Breathing Ring backdrop behind Arabic */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
              <motion.div
                animate={{
                  scale: breathPhase === 'Inhale' ? 1.5 : breathPhase === 'Hold' ? 1.6 : breathPhase === 'Exhale' ? 1.1 : 1.0,
                  opacity: breathPhase === 'Inhale' ? 0.25 : breathPhase === 'Hold' ? 0.35 : breathPhase === 'Exhale' ? 0.15 : 0.1
                }}
                transition={{ duration: 3, ease: 'easeInOut' }}
                className="w-72 h-72 rounded-full border-2 border-brand/40 flex items-center justify-center"
              >
                <div className="w-56 h-56 rounded-full border border-brand/20 flex items-center justify-center">
                  <div className="w-40 h-40 rounded-full border border-brand/10 bg-brand/5 backdrop-blur-sm" />
                </div>
              </motion.div>
            </div>

            {/* Breathing Phase Callout */}
            <div className="z-10 mb-4 md:mb-6 flex flex-col items-center gap-2 shrink-0">
              <div className="p-1.5 px-3 bg-white/[0.02] border border-white/5 rounded-full backdrop-blur-md flex items-center gap-2">
                <Wind size={12} className="text-brand animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#2dd4bf]">
                  {breathPhase}
                </span>
              </div>
              <span className="text-xs text-white/40">
                {breathPhase === 'Inhale' && 'Slowly take deep breath...'}
                {breathPhase === 'Hold' && 'Hold gently and focus...'}
                {breathPhase === 'Exhale' && 'Release breath, feel tension dissolve...'}
                {breathPhase === 'Rest' && 'Quietly admire the moment...'}
              </span>
            </div>

            {/* Giant Arabic Text */}
            <motion.h1
              layoutId={`theatre-arabic-${zikr.id}`}
              className={cn(
                "z-10 font-serif font-semibold text-white tracking-wide filter drop-shadow-[0_10px_30px_rgba(45,212,191,0.25)] select-none max-w-3xl px-4",
                textSizeClass
              )}
              animate={{ scale: [1, 1.02, 1] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            >
              {zikr.text}
            </motion.h1>

            {/* Transliteration */}
            {zikr.transliteration && (
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className={cn(
                  "z-10 font-semibold tracking-wide cursor-text selection:bg-brand/35 selection:text-white px-4",
                  transliterationSizeClass
                )}
              >
                {zikr.transliteration}
              </motion.p>
            )}

            {/* Literal Translation */}
            {zikr.translation && (
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className={cn(
                  "z-10 italic font-light tracking-wide cursor-text selection:bg-brand/35 selection:text-white px-4",
                  translationSizeClass
                )}
              >
                "{zikr.translation}"
              </motion.p>
            )}
          </main>

          {/* Bottom Control Actions (Glass Bar) */}
          <footer className="z-10 flex flex-col items-center gap-4 w-full max-w-xl mx-auto mt-auto">
            
            {/* Quick preset selector and manual adjuster */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-white/[0.02] border border-white/5 rounded-2xl w-full select-none shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                <span className="text-[9px] font-bold text-white/40 uppercase tracking-[0.15em] mr-1 whitespace-nowrap">SET TARGET:</span>
                {[7, 11, 33, 99, 100, 1000].map((preset) => (
                  <button
                    key={preset}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onUpdateTargetCount) onUpdateTargetCount(preset);
                    }}
                    className={cn(
                      "px-2.5 py-1 text-[10px] font-bold font-mono rounded-lg border transition-all cursor-pointer whitespace-nowrap",
                      targetCount === preset
                        ? "bg-brand text-slate-950 border-brand font-black shadow-[0_0_12px_rgba(45,212,191,0.3)]"
                        : "bg-white/5 border-white/5 text-white/50 hover:bg-white/10 hover:border-white/15 hover:text-white"
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {/* Manual adjuster */}
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl px-2 py-1 shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const newTarget = Math.max(1, targetCount - 1);
                    if (onUpdateTargetCount) onUpdateTargetCount(newTarget);
                  }}
                  className="p-1 hover:text-brand text-white/40 transition-colors cursor-pointer"
                  title="Decrease target recitations"
                >
                  <Minus size={11} />
                </button>
                <span className="text-[10px] font-bold text-white/80 font-mono w-6 text-center select-all">
                  {targetCount}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const newTarget = targetCount + 1;
                    if (onUpdateTargetCount) onUpdateTargetCount(newTarget);
                  }}
                  className="p-1 hover:text-brand text-white/40 transition-colors cursor-pointer"
                  title="Increase target recitations"
                >
                  <Plus size={11} />
                </button>
              </div>
            </div>

            {/* Tasbih counter and Increment */}
            <div className={cn(
              "w-full bg-[#0d143c]/75 border rounded-2xl p-4 pb-5 backdrop-blur-xl flex items-center justify-between shadow-[0_12px_40px_rgba(0,0,0,0.55)] transition-all duration-500 relative overflow-hidden",
              isReached ? "border-emerald-500/35 bg-[#071d24]/65 shadow-[0_12px_45px_rgba(16,185,129,0.15)]" : "border-white/10"
            )}>
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-[9px] font-bold uppercase tracking-widest",
                    isReached ? "text-emerald-400" : "text-[#2fefe0]/70"
                  )}>
                    RECITATION PROGRESS
                  </span>
                  {isReached && (
                    <motion.span 
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[8px] font-extrabold tracking-wider uppercase animate-pulse"
                    >
                      <Sparkles size={8} />
                      REACHED
                    </motion.span>
                  )}
                </div>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className={cn(
                    "text-3xl font-black font-mono transition-all duration-300",
                    isReached ? "text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.5)]" : "text-brand drop-shadow-[0_0_8px_rgba(45,212,191,0.3)]"
                  )}>
                    {todayCount}
                  </span>
                  <span className="text-sm font-bold text-white/30 font-mono">
                    / {targetCount}
                  </span>
                </div>
              </div>
              
              <div className="flex gap-2 relative z-10">
                <button
                  onClick={onResetCount}
                  className="p-3 text-white/30 hover:text-red-400 bg-white/[0.03] hover:bg-red-500/10 border border-white/5 hover:border-red-500/15 rounded-xl transition-all"
                  title="Reset counter to zero"
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  onClick={onDecrementCount}
                  disabled={todayCount <= 0}
                  className="p-3 text-white/30 hover:text-brand bg-white/[0.03] hover:bg-brand/10 border border-white/5 hover:border-brand/15 rounded-xl transition-all disabled:opacity-20 disabled:pointer-events-none"
                  title="Subtract one recitation count"
                >
                  <Minus size={14} />
                </button>
                <button
                  onClick={onIncrementCount}
                  className={cn(
                    "px-6 py-3 text-slate-950 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-2 hover:scale-105 active:scale-95 transition-all select-none",
                    isReached 
                      ? "bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 shadow-[0_0_25px_rgba(52,211,153,0.35)]" 
                      : "bg-brand hover:bg-[#2fe0cc] shadow-[0_0_20px_rgba(45,212,191,0.25)]"
                  )}
                >
                  <Plus size={14} />
                  <span>Count Recited</span>
                </button>
              </div>

              {/* Progress Bar track across bottom cover */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/[0.04]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  className={cn(
                    "h-full rounded-r transition-all duration-300",
                    isReached ? "bg-gradient-to-r from-emerald-500 to-teal-400" : "bg-gradient-to-r from-brand to-cyan-400"
                  )}
                />
              </div>
            </div>

            {/* Play Mode Selector */}
            {onTogglePlayAll && (
              <div className="flex bg-white/[0.02] border border-white/5 rounded-2xl p-1 shadow-inner relative select-none shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isPlayingAll) {
                      onTogglePlayAll();
                    }
                  }}
                  className={cn(
                    "px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer font-sans",
                    !isPlayingAll
                      ? "bg-brand text-slate-950 font-black shadow-[0_2px_10px_rgba(45,212,191,0.2)]"
                      : "text-white/40 hover:text-white"
                  )}
                >
                  Single Repeat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isPlayingAll) {
                      onTogglePlayAll();
                    }
                  }}
                  className={cn(
                    "px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer font-sans",
                    isPlayingAll
                      ? "bg-brand text-slate-950 font-black shadow-[0_2px_10px_rgba(45,212,191,0.2)]"
                      : "text-white/40 hover:text-brand"
                  )}
                >
                  Continuous Flow (Play All)
                </button>
              </div>
            )}

            {/* Play controls */}
            <div className="flex items-center gap-8 bg-white/[0.02] border border-white/5 rounded-full px-8 py-3.5 backdrop-blur-md">
              <button
                onClick={onPrev}
                className="p-2 text-white/40 hover:text-white rounded-full transition-colors active:scale-90"
              >
                <SkipBack size={18} />
              </button>

              <button
                onClick={onTogglePlay}
                className="w-12 h-12 bg-white text-slate-950 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-[0_0_15px_rgba(255,255,255,0.2)]"
                title={isPaused ? "Play virtual voice audition" : "Pause virtual voice"}
              >
                {isPaused ? <Play size={20} fill="currentColor" className="translate-x-0.5" /> : <Pause size={20} fill="currentColor" />}
              </button>

              <button
                onClick={onNext}
                className="p-2 text-white/40 hover:text-white rounded-full transition-colors active:scale-90"
              >
                <SkipForward size={18} />
              </button>
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
