import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence, Reorder, MotionConfig } from 'motion/react';
import { 
  Play, 
  Pause, 
  Heart, 
  Plus, 
  Minus,
  Trash2, 
  Edit2, 
  LogIn, 
  LogOut, 
  Search,
  Settings,
  Volume2,
  Calendar,
  SkipForward,
  SkipBack,
  History,
  CheckCircle2,
  X,
  ListMusic,
  Download,
  MoreVertical,
  PlayCircle,
  GripVertical,
  Wifi,
  WifiOff,
  Database,
  Check,
  Copy,
  TrendingUp,
  Share2,
  Award,
  Trophy,
  CloudDownload,
  CloudLightning,
  RefreshCw,
  Globe,
  Shuffle,
  Dices,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Keyboard,
  Menu,
  Sliders,
  User,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Activity,
  Bell
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';
import { auth, signInWithGoogle, signOutUser, db, handleFirestoreError, OperationType } from './lib/firebase';
import { doc, getDoc, setDoc, getDocs, collection } from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { useZikrStore, Zikr, getDefaultTagsForText } from './store/useZikrStore';
import { useJournalStore } from './store/useJournalStore';
import { useJourneyStore, PREDEFINED_JOURNEYS } from './store/useJourneyStore';
import { useMoodStore } from './store/useMoodStore';
import { getLocalCacheStats, clearAllLocalCache, getAllCachedAudios, CacheEntry } from './lib/audioCacheDb';
import { 
  generateTTS, 
  playAudio, 
  playAudioWithCrossfade,
  playSoftChime,
  playNotificationSound,
  downloadAudio, 
  speakWithBrowser, 
  cancelBrowserSpeech, 
  stopCurrentAudio,
  pauseAudio,
  resumeAudio,
  evictAudioCache,
  generateCustomDua,
  translateAndTransliterateZikr,
  generateBackdropImage,
  setAudioVolume,
  getAudioVolume,
  getPlaybackAmplitude
} from './lib/gemini';
import { cn } from './lib/utils';
import { WaveformVisualizer } from './components/WaveformVisualizer';
import { AiCompanionModal } from './components/AiCompanionModal';
import { ContemplationChat } from './components/ContemplationChat';
import { RecitationTheatre } from './components/RecitationTheatre';
import { MoodCheckInModal } from './components/MoodCheckInModal';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { BreathingExercise } from './components/BreathingExercise';
import { SpiritualJournalDrawer } from './components/SpiritualJournalDrawer';
import { CustomDropdown } from './components/CustomDropdown';
import { generateWeeklyPDFReport } from './utils/pdfExport';
import { BarakahIcon, BarakahFullLogo } from './components/BarakahLogo';
import { Sparkles, HelpCircle, Tag, MessageSquare, Image, Compass, FileText, BookOpen, Clock, Infinity as InfinityIcon, Sun, Moon, Zap, Lightbulb, Info, LayoutGrid, List } from 'lucide-react';
import AsmaConstellationMap from './components/AsmaConstellationMap';

// --- Components ---

const AudioBars = () => (
  <div className="flex items-end gap-0.5 h-4">
    {[1, 2, 3, 4].map((i) => (
      <div 
        key={i} 
        className="w-0.5 bg-brand wave-bar" 
        style={{ animationDelay: `${i * 0.15}s` }}
      />
    ))}
  </div>
);

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-950/95 border border-white/10 p-2.5 rounded-xl shadow-2xl backdrop-blur-md">
        <p className="text-[9px] font-mono uppercase tracking-wider text-white/40">{payload[0].payload.dayName}, {payload[0].payload.label}</p>
        <p className="text-xs font-bold text-brand mt-1 flex items-center gap-1">
          {payload[0].value} <span className="text-[10px] text-white/50 font-normal">Taps</span>
        </p>
      </div>
    );
  }
  return null;
};

// --- Tag Colors Styling Helper ---
const getTagStyles = (tag: string) => {
  const t = tag.toUpperCase();
  if (t === "MORNING") return "bg-amber-500/10 text-amber-400 border-amber-500/15";
  if (t === "EVENING") return "bg-indigo-500/10 text-indigo-400 border-indigo-500/15";
  if (t === "PROTECTION" || t === "REFUGE") return "bg-teal-500/10 text-teal-400 border-teal-500/15";
  if (t === "PRAISE" || t === "GLORY" || t === "GRATITUDE") return "bg-emerald-500/10 text-emerald-400 border-emerald-500/15";
  if (t === "MERCY" || t === "LOVE" || t === "HEALING") return "bg-rose-500/10 text-rose-400 border-rose-500/15";
  if (t === "FORGIVENESS" || t === "REPENTANCE") return "bg-pink-500/10 text-pink-400 border-pink-500/15";
  if (t === "PEACE" || t === "WELL-BEING") return "bg-sky-500/10 text-sky-400 border-sky-500/15";
  if (t === "KNOWLEDGE" || t === "GUIDANCE") return "bg-purple-500/10 text-purple-400 border-purple-500/15";

  // Deterministic fallback
  const colors = [
    "bg-teal-500/10 text-teal-400 border-teal-500/15",
    "bg-blue-500/10 text-blue-400 border-blue-500/15",
    "bg-violet-500/10 text-violet-400 border-violet-500/15",
    "bg-amber-500/10 text-amber-500/90 border-amber-500/15",
    "bg-rose-500/10 text-rose-400 border-rose-500/15"
  ];
  let hash = 0;
  for (let i = 0; i < t.length; i++) {
    hash = t.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

// --- Highlight Text Helper ---
const HighlightText = ({ text, highlight }: { text: string; highlight: string }) => {
  if (!highlight.trim()) {
    return <>{text}</>;
  }
  
  // Escape regex special characters
  const escapedHighlight = highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escapedHighlight})`, "gi");
  const parts = text.split(regex);
  
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-brand/20 text-brand font-bold rounded px-0.5">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
};

const AmplitudeWave = ({ isActive }: { isActive: boolean }) => {
  const [amplitude, setAmplitude] = useState(0);

  useEffect(() => {
    if (!isActive) {
      setAmplitude(0);
      return;
    }

    let animFrameId: number;
    const update = () => {
      const amp = getPlaybackAmplitude();
      setAmplitude(prev => {
        const diff = amp - prev;
        return prev + diff * 0.35; // smooth damping
      });
      animFrameId = requestAnimationFrame(update);
    };

    update();
    return () => {
      cancelAnimationFrame(animFrameId);
    };
  }, [isActive]);

  if (!isActive) return null;

  const barCount = 18;
  return (
    <div className="flex items-center justify-between gap-1.5 h-8 my-2 px-3 bg-white/[0.02] border border-white/5 rounded-xl transition-all duration-500 overflow-hidden select-none">
      <span className="text-[7.5px] font-mono text-brand/50 uppercase tracking-widest font-extrabold shrink-0">Playback Wave</span>
      <div className="flex items-center justify-center gap-[3px] flex-1 h-full px-2">
        {Array.from({ length: barCount }).map((_, idx) => {
          const multiplier = Math.sin((idx / (barCount - 1)) * Math.PI); // center bars are naturally taller
          const idleWave = Math.sin(Date.now() / 220 + idx * 0.45) * 0.12 + 0.15;
          const finalHeight = Math.max(0.1, amplitude > 0.05 ? amplitude * multiplier : idleWave);
          
          return (
            <div
              key={idx}
              className="w-[3px] rounded-full transition-all duration-75"
              style={{
                height: `${Math.max(4, finalHeight * 22)}px`,
                backgroundColor: amplitude > 0.3 
                  ? `rgba(45, 212, 191, ${0.4 + finalHeight * 0.6})` 
                  : `rgba(168, 85, 247, ${0.4 + finalHeight * 0.6})`,
                boxShadow: amplitude > 0.4 
                  ? `0 0 6px rgba(45, 212, 191, ${finalHeight * 0.6})` 
                  : 'none'
              }}
            />
          );
        })}
      </div>
      <span className="text-[8px] font-mono text-[#a855f7]/80 shrink-0 font-extrabold w-8 text-right">
        {Math.round(amplitude * 100)}%
      </span>
    </div>
  );
};

const ZikrCard = ({ 
  zikr, 
  isFavorite, 
  onToggleFav, 
  onEdit, 
  onDelete, 
  isActive, 
  onPlay,
  onDownload,
  onAddToQueue,
  index,
  total,
  isCached = false,
  todayCount = 0,
  onIncrementCount,
  onDecrementCount,
  onResetCount,
  searchQuery = "",
  onConverse,
  onOpenGallery,
  onGenerateBackdrop,
  isGeneratingBackdrop = false,
  onSyncSingle,
  isSyncingSingle = false,
  onSelect
}: { 
  zikr: Zikr; 
  isFavorite: boolean; 
  onToggleFav: () => void; 
  onEdit: () => void; 
  onDelete: () => void;
  isActive: boolean;
  onPlay: () => void;
  onDownload: () => void;
  onAddToQueue: () => void;
  index: number;
  total: number;
  isCached?: boolean;
  todayCount?: number;
  onIncrementCount: () => void;
  onDecrementCount: () => void;
  onResetCount: () => void;
  searchQuery?: string;
  onConverse: () => void;
  onOpenGallery: () => void;
  onGenerateBackdrop: () => void;
  isGeneratingBackdrop?: boolean;
  onSyncSingle?: () => void;
  isSyncingSingle?: boolean;
  onSelect?: () => void;
}) => {
  const [copied, setCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const isAdminCardCheck = auth.currentUser?.uid === 'bFNgH0aKyNelj675Sj2xTldRvuX2';
  const [localNotes, setLocalNotes] = useState(zikr.notes || '');
  const [localFocusTime, setLocalFocusTime] = useState<string>(
    zikr.recommendedFocusTime !== undefined && zikr.recommendedFocusTime !== null 
      ? String(zikr.recommendedFocusTime) 
      : ''
  );
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [tapRipple, setTapRipple] = useState(false);
  const updateZikrNotes = useZikrStore(state => state.updateZikrNotes);
  const updateZikrInfiniteLoop = useZikrStore(state => state.updateZikrInfiniteLoop);

  const handleQuickCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const copyVal = `${zikr.text}\n${zikr.transliteration || ''}`.trim();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(copyVal);
        setQuickCopied(true);
        setTimeout(() => setQuickCopied(false), 2000);
      }
    } catch (err) {
      console.error('Failed to quick copy:', err);
    }
  };

  useEffect(() => {
    setLocalNotes(zikr.notes || '');
    setLocalFocusTime(
      zikr.recommendedFocusTime !== undefined && zikr.recommendedFocusTime !== null 
        ? String(zikr.recommendedFocusTime) 
        : ''
    );
  }, [zikr.notes, zikr.recommendedFocusTime]);

  const handleSaveNotes = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSavingNotes(true);
    try {
      const parsedTime = localFocusTime.trim() !== '' ? Number(localFocusTime) : null;
      await updateZikrNotes(zikr.id, localNotes, parsedTime);
    } catch (err) {
      console.error('Failed to save notes:', err);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareText = `✨ Barakah ✨\n\n"${zikr.text}"\n${zikr.transliteration ? `Transliteration: ${zikr.transliteration}\n` : ''}${zikr.translation ? `\nTranslation: ${zikr.translation}` : ''}`;
    
    // Check if web share is available
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Barakah',
          text: shareText,
        });
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          // fallback to clipboard
          try {
            await navigator.clipboard.writeText(shareText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch (clipErr) {
            console.error('Failed to copy text:', clipErr);
          }
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (clipErr) {
        console.error('Failed to copy text:', clipErr);
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      onClick={() => {
        if (onSelect) onSelect();
      }}
      className={cn(
        "relative group p-5 rounded-2xl transition-all duration-500 flex flex-col overflow-hidden cursor-pointer hover:border-brand/40",
        isExpanded ? "h-auto" : "h-[375px]",
        zikr.imageBackdrop 
          ? "bg-slate-950/20 border border-white/10 hover:bg-slate-950/30 shadow-2xl has-backdrop" 
          : "glass hover:bg-white/10",
        isActive && (zikr.imageBackdrop ? "border-brand/60 ring-1 ring-brand/40 bg-slate-950/40 has-backdrop" : "glass-active ring-1 ring-brand/50")
      )}
    >
      {/* Subtle Tap Haptic Background Ripple */}
      <AnimatePresence>
        {tapRipple && (
          <motion.div
            key="haptic-ripple"
            initial={{ opacity: 0.4, scale: 0.85 }}
            animate={{ opacity: 0, scale: 1.15 }}
            exit={{ opacity: 0 }}
            onAnimationComplete={() => setTapRipple(false)}
            className="absolute inset-x-0 inset-y-0 bg-brand/20 pointer-events-none z-0 rounded-2xl"
            transition={{ duration: 0.45, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>

      {/* Ambient background backdrop */}
      {zikr.imageBackdrop && (
        <div className="absolute inset-0 z-0 overflow-hidden rounded-2xl pointer-events-none select-none transition-all duration-500">
          <motion.img 
            src={zikr.imageBackdrop} 
            alt="Ambient focus backdrop" 
            className="w-full h-full object-cover opacity-25 group-hover:opacity-90 filter brightness-[0.5] group-hover:brightness-[0.85] contrast-[1.05] transition-all duration-700 ease-out group-hover:scale-105"
            animate={isActive ? { scale: [1, 1.05, 1], rotate: [0, 0.3, 0] } : {}}
            transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
            referrerPolicy="no-referrer"
          />
          {/* Transition the gradient overlay on hover to be lighter and more translucent */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-slate-950/45 group-hover:from-slate-950/90 group-hover:via-slate-950/60 group-hover:to-transparent transition-all duration-500 ease-out" />
        </div>
      )}

      {/* Backdrop Generation Loader */}
      {isGeneratingBackdrop && (
        <div className="absolute inset-0 z-20 rounded-2xl bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-4 text-center">
          <div className="relative">
            <Sparkles size={24} className="text-[#a855f7] animate-bounce" />
            <div className="absolute -inset-1.5 blur bg-[#a855f7]/40 rounded-full animate-pulse" />
          </div>
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.2em] font-extrabold text-[#c084fc] animate-pulse">Painting Backdrop</p>
            <p className="text-[9px] text-white/50 max-w-[160px] mx-auto">Gemini is translating the spiritual elements into focus art...</p>
          </div>
        </div>
      )}

      <div className="flex justify-between items-start mb-3 relative z-10">
        <div className="flex items-center gap-2">
          <div className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-white/10 hover:text-white/40 transition-colors">
            <GripVertical size={14} />
          </div>
          <div className={cn(
            "px-2 py-0.5 rounded-md text-[10px] font-mono font-bold tracking-wider flex items-center gap-1 shrink-0 select-none",
            isActive 
              ? "bg-brand/15 border border-brand/35 text-brand" 
              : "bg-white/5 border border-white/10 text-white/60"
          )}>
            {isActive && <span className="w-1 h-1 rounded-full bg-brand animate-pulse" />}
            <span>{(index + 1).toString().padStart(2, '0')}/{total}</span>
          </div>
          {isCached ? (
            <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 rounded text-[8px] font-bold font-mono tracking-wider flex items-center gap-1 select-none" title="Stored inside offline Local Storage">
              <span className="w-1 h-1 rounded-full bg-emerald-400"></span>
              OFFLINE READY
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onSyncSingle) onSyncSingle();
              }}
              disabled={isSyncingSingle}
              className={cn(
                "px-2 py-0.5 rounded text-[8px] font-bold font-mono tracking-wider flex items-center gap-1 border transition-all cursor-pointer",
                isSyncingSingle
                  ? "bg-brand/15 border-brand/35 text-brand animate-pulse"
                  : "bg-white/5 border-white/10 text-white/40 hover:bg-brand/10 hover:border-brand/35 hover:text-brand"
              )}
              title="Sync this specific Zikr offline"
            >
              <CloudLightning size={8} className={cn(isSyncingSingle && "animate-bounce text-brand")} />
              <span>{isSyncingSingle ? "SYNCING..." : "SYNC OFFLINE"}</span>
            </button>
          )}
        </div>
        <div className="flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
           {/* Converse Button */}
           <button 
             onClick={(e) => { e.stopPropagation(); onConverse(); }} 
             title="Converse with Spiritual AI" 
             className="p-1.5 text-white/45 hover:text-brand hover:scale-110 active:scale-95 transition-all"
           >
             <MessageSquare size={14} />
           </button>
           
           {/* Custom Art Backdrop Button */}
           <button 
             onClick={(e) => { e.stopPropagation(); onGenerateBackdrop(); }} 
             title={zikr.imageBackdrop ? "Re-generate Backdrop Art" : "AI Generate Backdrop Art"} 
             disabled={isGeneratingBackdrop}
             className={cn(
               "p-1.5 transition-all hover:scale-110 active:scale-95",
               zikr.imageBackdrop ? "text-purple-400 hover:text-purple-300" : "text-white/45 hover:text-purple-400",
               isGeneratingBackdrop && "opacity-50 cursor-not-allowed"
             )}
           >
             <Image size={14} />
           </button>

           {/* View Fullscreen Art Gallery */}
           {zikr.imageBackdrop && (
             <button 
               onClick={(e) => { e.stopPropagation(); onOpenGallery(); }} 
               title="Open HD Art Gallery View" 
               className="p-1.5 text-[#2dd4bf] hover:text-brand hover:scale-110 active:scale-95 transition-all"
             >
               <Maximize2 size={13} />
             </button>
           )}

           <button onClick={(e) => { e.stopPropagation(); onAddToQueue(); }} title="Add to Queue" className="p-1.5 text-white/40 hover:text-brand transition-colors">
             <ListMusic size={14} />
           </button>
           <button onClick={(e) => { e.stopPropagation(); onDownload(); }} title="Download as WAV" className="p-1.5 text-white/40 hover:text-brand transition-colors">
              <Download size={14} />
            </button>
            <button 
              onClick={handleQuickCopy} 
              title={quickCopied ? "Copied Arabic & Transliteration!" : "Quick Copy Arabic + Transliteration"} 
              className={cn(
                "p-1.5 transition-all duration-200", 
                quickCopied ? "text-[#2dd4bf] scale-110" : "text-white/40 hover:text-[#2dd4bf] hover:scale-110"
              )}
            >
              {quickCopied ? <Check size={14} /> : <Copy size={14} />}
            </button>
           <button 
             onClick={handleShare} 
             title={copied ? "Copied!" : "Share Zikr"} 
             className={cn(
               "p-1.5 transition-colors", 
               copied ? "text-emerald-400" : "text-white/40 hover:text-brand"
             )}
           >
             {copied ? <Check size={14} /> : <Share2 size={14} />}
           </button>
           {isAdminCardCheck && (
             <>
               <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="p-1.5 text-white/40 hover:text-white transition-colors">
                 <Edit2 size={14} />
               </button>
               <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-1.5 text-white/40 hover:text-red-400 transition-colors">
                 <X size={14} />
               </button>
             </>
           )}
        </div>
      </div>
      
      <div className="flex-1 mb-4 relative z-10">
        <div className="flex gap-4 items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
               <h3 className={cn(
                 "text-xl md:text-2xl font-semibold leading-relaxed font-serif transition-colors line-clamp-1 flex-1",
                 isActive ? "text-brand glow-text" : "text-white/95"
               )} title={zikr.text}>
                 <HighlightText text={zikr.text} highlight={searchQuery} />
               </h3>
               <button 
                 onClick={handleQuickCopy}
                 title={quickCopied ? "Copied Arabic & Transliteration!" : "Quick Copy Arabic + Transliteration"}
                 className={cn(
                   "p-1.5 rounded-lg border transition-all duration-300 pointer-events-auto shrink-0 cursor-pointer self-start",
                   quickCopied 
                     ? "bg-[#2dd4bf]/20 border-[#2dd4bf]/40 text-[#2dd4bf] shadow-[0_0_8px_rgba(45,212,191,0.2)]"
                     : "bg-white/5 border-white/5 text-white/45 hover:bg-white/10 hover:text-white"
                 )}
               >
                 {quickCopied ? <Check size={11} className="stroke-[3]" /> : <Copy size={11} />}
               </button>
             </div>
            {zikr.transliteration && (
              <p className="text-sm text-white/50 font-medium mt-1.5 line-clamp-1" title={zikr.transliteration}>
                <HighlightText text={zikr.transliteration} highlight={searchQuery} />
              </p>
            )}
            {zikr.translation && (
              <p className="text-xs text-white/30 italic font-light mt-1.5 line-clamp-2" title={zikr.translation}>
                <HighlightText text={zikr.translation} highlight={searchQuery} />
              </p>
            )}
          </div>

          {/* Miniature Painted Focus Canvas art top-right thumbnail */}
          {zikr.imageBackdrop && (
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div 
                onClick={(e) => { e.stopPropagation(); onConverse(); }}
                className="w-14 h-14 md:w-16 md:h-16 relative rounded-xl overflow-hidden border border-white/10 shadow-lg group/canvas cursor-zoom-in hover:border-purple-500/30 transition-all duration-300"
                title="Click to learn about this focus artwork context"
              >
                <img 
                  src={zikr.imageBackdrop} 
                  alt="Contemplative focus art" 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover/canvas:scale-110"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-black/10 group-hover/canvas:bg-transparent transition-colors flex items-center justify-center">
                  <Eye size={12} className="text-white opacity-0 group-hover/canvas:opacity-100 transition-opacity drop-shadow-md" />
                </div>
                <div className="absolute bottom-1 right-1 px-1 bg-slate-950/80 backdrop-blur-md rounded border border-white/10 text-[6px] tracking-wide text-[#d8b4fe] font-extrabold flex items-center gap-0.5">
                  <Sparkles size={6} className="text-purple-400" />
                  <span>ART</span>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onOpenGallery(); }}
                className="text-[8px] text-[#2dd4bf] hover:text-white font-mono uppercase tracking-widest font-black bg-[#2dd4bf]/10 hover:bg-[#2dd4bf]/30 border border-[#2dd4bf]/25 px-1.5 py-0.5 rounded cursor-pointer transition-all flex items-center gap-0.5"
                title="Open HD Art Gallery"
              >
                <Maximize2 size={7} />
                <span>Gallery</span>
              </button>
            </div>
          )}
        </div>

        {zikr.tags && zikr.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {zikr.tags.filter(t => t && t.trim() !== "").map((tag, tagIdx) => (
              <span 
                key={`${tag}-${tagIdx}`} 
                className={cn(
                  "px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border font-sans pointer-events-none",
                  getTagStyles(tag)
                )}
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <AmplitudeWave isActive={isActive} />

        {/* Dedicated Prominent AI Actions Bar */}
        <div className={cn(
          "grid grid-cols-2 gap-2 border-t border-white/5 relative z-10",
          isActive ? "mt-2 pt-2" : "mt-4 pt-3.5"
        )}>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onConverse(); }}
            title="Converse and contemplate deeply with Nurul AI"
            className="py-2 px-3 rounded-xl bg-teal-500/10 border border-teal-500/20 hover:bg-teal-500/20 hover:border-teal-400/30 text-teal-300 text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:scale-[1.02] active:scale-95"
          >
            <MessageSquare size={12} className="text-[#2dd4bf]" />
            <span>AI Partner</span>
          </button>
          
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onGenerateBackdrop(); }}
            disabled={isGeneratingBackdrop}
            title={zikr.imageBackdrop ? "Re-generate beautiful abstract focus canvas" : "AI generator paints custom visual backdrop for contemplation"}
            className={cn(
              "py-2 px-3 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:scale-[1.02] active:scale-95",
              zikr.imageBackdrop 
                ? "bg-purple-500/15 border border-purple-500/30 hover:bg-purple-500/25 hover:border-purple-400 text-purple-300" 
                : "bg-white/5 border border-white/10 text-white/70 hover:border-purple-500/30 hover:bg-purple-500/5 hover:text-purple-300"
            )}
          >
            <Sparkles size={11} className={cn("text-[#c084fc]", isGeneratingBackdrop && "animate-spin")} />
            <span>{zikr.imageBackdrop ? "Regen Art" : "AI Backdrop"}</span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between mt-auto gap-4 relative z-10">
        <button 
          onClick={(e) => { e.stopPropagation(); onPlay(); }}
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 shrink-0",
            isActive ? "bg-brand text-slate-900 scale-110 shadow-[0_0_15px_rgba(45,212,191,0.4)]" : "bg-white/10 text-white hover:bg-brand hover:text-slate-900"
          )}
        >
          {isActive ? <AudioBars /> : <Play size={16} fill="currentColor" />}
        </button>

        {/* Dynamic Tasbih Counter */}
        <div 
          onClick={(e) => e.stopPropagation()}
          className="flex items-center bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-white/10 rounded-full px-2.5 py-1 transition-all group/counter select-none overflow-hidden shrink-0 gap-1"
        >
          <span className="text-white/40 text-[9px] tracking-wider font-extrabold font-sans ml-1">TASBIH:</span>
          
          <button 
            type="button"
            onClick={(e) => { 
              e.stopPropagation(); 
              if (todayCount > 0) onDecrementCount(); 
            }}
            disabled={todayCount <= 0}
            className="p-1 text-brand/70 hover:text-brand active:scale-75 transition-all disabled:opacity-20 disabled:pointer-events-none"
            title="Subtract one Tasbih"
          >
            <Minus size={11} />
          </button>

          <motion.span 
            key={todayCount}
            initial={{ scale: 1 }}
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ duration: 0.18, ease: "easeInOut" }}
            className="inline-block text-brand font-black text-sm drop-shadow-[0_0_4px_rgba(45,212,191,0.2)] min-w-[14px] text-center"
          >
            {todayCount}
          </motion.span>

          <button 
            type="button"
            onClick={(e) => { 
              e.stopPropagation(); 
              onIncrementCount(); 
              setTapRipple(false);
              setTimeout(() => setTapRipple(true), 10);
            }}
            className="p-1 text-brand/70 hover:text-brand active:scale-110 transition-all font-bold"
            title="Add one Tasbih"
          >
            <Plus size={11} />
          </button>

          {todayCount > 0 && (
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); onResetCount(); }}
              className="text-white/25 hover:text-red-400 p-1 ml-1 rounded transition-colors"
              title="Reset Count"
            >
              <X size={10} />
            </button>
          )}
        </div>

        <button 
          onClick={(e) => { e.stopPropagation(); onToggleFav(); }}
          className={cn(
            "transition-colors p-2 shrink-0",
            isFavorite ? "text-red-500 scale-110" : "text-white/20 hover:text-red-400"
          )}
        >
          <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
        </button>

        <button 
          type="button"
          onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }}
          title={isExpanded ? "Hide Reflections & Notes" : "View Reflections & Notes"}
          className={cn(
            "transition-colors p-2 shrink-0 relative cursor-pointer",
            isExpanded ? "text-brand animate-pulse" : "text-white/20 hover:text-brand"
          )}
        >
          <FileText size={18} />
          {zikr.notes && zikr.notes.trim() !== '' && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
          )}
        </button>
      </div>

      {/* Expanded Reflections / Notes Panel */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4 pt-4 border-t border-white/5 relative z-10 space-y-3 overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const dbFocusTime = zikr.recommendedFocusTime !== undefined && zikr.recommendedFocusTime !== null 
                ? String(zikr.recommendedFocusTime) 
                : '';
              const hasChanges = localNotes !== (zikr.notes || '') || localFocusTime !== dbFocusTime;
              const isAnySaved = (zikr.notes && zikr.notes.trim() !== '') || (zikr.recommendedFocusTime !== undefined && zikr.recommendedFocusTime !== null);

              return (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-mono tracking-widest text-white/40 flex items-center gap-1 select-none">
                      <FileText size={11} className="text-brand" />
                      Personal Reflections & Focus
                    </span>
                    {isAnySaved && (
                      <span className="text-[9px] text-[#2dd4bf] font-mono font-bold uppercase tracking-widest bg-[#2dd4bf]/10 px-2 py-0.5 rounded-md border border-[#2dd4bf]/25 select-none animate-bounce">Saved</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] tracking-wider uppercase text-white/30 font-semibold block">Reflections & Contemplation Notes</label>
                    <textarea
                      value={localNotes}
                      onChange={(e) => setLocalNotes(e.target.value)}
                      placeholder="Save your personal reflections, custom meanings, or lessons from this prayer here..."
                      rows={3}
                      className="w-full bg-slate-950/40 border border-white/10 rounded-xl p-3 text-xs text-white/80 placeholder:text-white/25 focus:outline-none focus:border-brand/40 focus:bg-slate-950/60 transition-all resize-none shadow-inner"
                    />
                  </div>

                  {/* Recommended Focus Time Field */}
                  <div className="space-y-1 pt-1">
                    <label className="text-[9px] tracking-wider uppercase text-white/30 font-semibold flex items-center gap-1.5 select-none">
                      <Clock size={11} className="text-brand" />
                      Recommended Focus Time (Minutes)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        max="120"
                        placeholder="E.g., 5"
                        value={localFocusTime}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '' || /^\d+$/.test(val)) {
                            setLocalFocusTime(val);
                          }
                        }}
                        className="w-24 bg-slate-950/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-brand/40 focus:bg-slate-950/60 transition-all shadow-inner"
                      />
                      <span className="text-[10px] text-white/40 font-mono">minutes of dedicated contemplation</span>
                    </div>
                  </div>

                  {/* Infinite Loop Toggle Field */}
                  <div className="flex items-center justify-between pt-3 border-t border-white/5">
                    <div className="space-y-0.5 max-w-[70%]">
                      <label className="text-[9px] tracking-wider uppercase text-white/30 font-semibold flex items-center gap-1.5 select-none text-left block">
                        <InfinityIcon size={11} className="inline text-purple-400" />
                        Infinite Recitation Loop
                      </label>
                      <p className="text-[10px] text-white/40 leading-tight font-sans text-left">
                        Continuous loop playback of this prayer, bypassing target totals.
                      </p>
                    </div>
                    {/* Beautiful Premium Switch */}
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        try {
                          await updateZikrInfiniteLoop(zikr.id, !zikr.isInfiniteLoop);
                        } catch (err) {
                          console.error("Failed to update infinite loop feature:", err);
                        }
                      }}
                      className={cn(
                        "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                        zikr.isInfiniteLoop ? "bg-purple-600/80 hover:bg-purple-600" : "bg-white/10 hover:bg-white/15"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                          zikr.isInfiniteLoop ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    {hasChanges && (
                      <button
                        type="button"
                        onClick={() => {
                          setLocalNotes(zikr.notes || '');
                          setLocalFocusTime(dbFocusTime);
                        }}
                        className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/40 hover:text-white/80 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSavingNotes || !hasChanges}
                      onClick={handleSaveNotes}
                      className={cn(
                        "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all select-none",
                        !hasChanges
                          ? "bg-white/5 text-white/20 cursor-default"
                          : "bg-brand text-slate-900 cursor-pointer hover:scale-105 active:scale-95 shadow-md shadow-brand/15"
                      )}
                    >
                      {isSavingNotes ? (
                        <>
                          <RefreshCw size={10} className="animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Check size={10} />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const ZikrListItem = ({ 
  zikr, 
  isFavorite, 
  onToggleFav, 
  onEdit, 
  onDelete, 
  isActive, 
  onPlay,
  onDownload,
  onAddToQueue,
  index,
  total,
  isCached = false,
  todayCount = 0,
  onIncrementCount,
  onDecrementCount,
  onResetCount,
  searchQuery = "",
  onConverse,
  onOpenGallery,
  onGenerateBackdrop,
  isGeneratingBackdrop = false,
  onSyncSingle,
  isSyncingSingle = false,
  onSelect
}: { 
  zikr: Zikr; 
  isFavorite: boolean; 
  onToggleFav: () => void; 
  onEdit: () => void; 
  onDelete: () => void;
  isActive: boolean;
  onPlay: () => void;
  onDownload: () => void;
  onAddToQueue: () => void;
  index: number;
  total: number;
  isCached?: boolean;
  todayCount?: number;
  onIncrementCount: () => void;
  onDecrementCount: () => void;
  onResetCount: () => void;
  searchQuery?: string;
  onConverse: () => void;
  onOpenGallery: () => void;
  onGenerateBackdrop: () => void;
  isGeneratingBackdrop?: boolean;
  onSyncSingle?: () => void;
  isSyncingSingle?: boolean;
  onSelect?: () => void;
}) => {
  const [copied, setCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const isAdminCardCheck = auth.currentUser?.uid === 'bFNgH0aKyNelj675Sj2xTldRvuX2';
  const [localNotes, setLocalNotes] = useState(zikr.notes || '');
  const [localFocusTime, setLocalFocusTime] = useState<string>(
    zikr.recommendedFocusTime !== undefined && zikr.recommendedFocusTime !== null 
      ? String(zikr.recommendedFocusTime) 
      : ''
  );
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [tapRipple, setTapRipple] = useState(false);
  const updateZikrNotes = useZikrStore(state => state.updateZikrNotes);
  const updateZikrInfiniteLoop = useZikrStore(state => state.updateZikrInfiniteLoop);

  const handleQuickCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const copyVal = `${zikr.text}\n${zikr.transliteration || ''}`.trim();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(copyVal);
        setQuickCopied(true);
        setTimeout(() => setQuickCopied(false), 2000);
      }
    } catch (err) {
      console.error('Failed to quick copy:', err);
    }
  };

  useEffect(() => {
    setLocalNotes(zikr.notes || '');
    setLocalFocusTime(
      zikr.recommendedFocusTime !== undefined && zikr.recommendedFocusTime !== null 
        ? String(zikr.recommendedFocusTime) 
        : ''
    );
  }, [zikr.notes, zikr.recommendedFocusTime]);

  const handleSaveNotes = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSavingNotes(true);
    try {
      const parsedTime = localFocusTime.trim() !== '' ? Number(localFocusTime) : null;
      await updateZikrNotes(zikr.id, localNotes, parsedTime);
    } catch (err) {
      console.error('Failed to save notes:', err);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareText = `✨ Barakah ✨\n\n"${zikr.text}"\n${zikr.transliteration ? `Transliteration: ${zikr.transliteration}\n` : ''}${zikr.translation ? `\nTranslation: ${zikr.translation}` : ''}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Barakah',
          text: shareText,
        });
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          try {
            await navigator.clipboard.writeText(shareText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch (clipErr) {
            console.error('Failed to copy text:', clipErr);
          }
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (clipErr) {
        console.error('Failed to copy text:', clipErr);
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      onClick={() => {
        if (onSelect) onSelect();
      }}
      className={cn(
        "relative group p-4 rounded-xl transition-all duration-300 flex flex-col overflow-hidden cursor-pointer border",
        zikr.imageBackdrop 
          ? "bg-slate-950/20 border-white/10 hover:bg-slate-950/30 hover:border-brand/30 shadow-md" 
          : "glass border-white/5 hover:bg-white/5 hover:border-brand/30",
        isActive && "border-brand/40 ring-1 ring-brand/20 bg-slate-950/30"
      )}
    >
      {/* Subtle Tap Haptic Background Ripple */}
      <AnimatePresence>
        {tapRipple && (
          <motion.div
            key="haptic-ripple"
            initial={{ opacity: 0.3, scale: 0.95 }}
            animate={{ opacity: 0, scale: 1.05 }}
            exit={{ opacity: 0 }}
            onAnimationComplete={() => setTapRipple(false)}
            className="absolute inset-x-0 inset-y-0 bg-brand/15 pointer-events-none z-0 rounded-xl"
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>

      {/* Backdrop Generation Loader */}
      {isGeneratingBackdrop && (
        <div className="absolute inset-0 z-20 rounded-xl bg-slate-950/90 backdrop-blur-sm flex items-center justify-between gap-3 px-6 py-2">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#a855f7] animate-bounce" />
            <span className="text-[10px] uppercase tracking-[0.2em] font-extrabold text-[#c084fc] animate-pulse">AI Art Backdrop</span>
          </div>
          <span className="text-[9px] text-white/40">Gemini is sketching your focus artwork...</span>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10 w-full">
        {/* Left column: Play, Index, Offline */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-white/10 hover:text-white/40 transition-colors">
            <GripVertical size={14} />
          </div>
          
          <div className={cn(
            "px-2 py-0.5 rounded-md text-[10px] font-mono font-bold tracking-wider select-none shrink-0",
            isActive ? "bg-brand/15 border border-brand/35 text-brand" : "bg-white/5 border border-white/10 text-white/60"
          )}>
            <span>{(index + 1).toString().padStart(2, '0')}</span>
          </div>

          <button 
            type="button"
            onClick={(e) => { e.stopPropagation(); onPlay(); }}
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 shrink-0",
              isActive ? "bg-brand text-slate-900 scale-105 shadow-[0_0_10px_rgba(45,212,191,0.3)]" : "bg-white/10 text-white hover:bg-brand hover:text-slate-900"
            )}
          >
            {isActive ? <AudioBars /> : <Play size={12} className="ml-0.5" fill="currentColor" />}
          </button>

          {isCached ? (
            <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 rounded text-[8px] font-bold font-mono tracking-wider flex items-center gap-1 select-none" title="Offline ready">
              <span className="w-1 h-1 rounded-full bg-emerald-400"></span>
              OFFLINE
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onSyncSingle) onSyncSingle();
              }}
              disabled={isSyncingSingle}
              className={cn(
                "px-1.5 py-0.5 rounded text-[8px] font-bold font-mono tracking-wider flex items-center gap-0.5 border transition-all cursor-pointer",
                isSyncingSingle
                  ? "bg-brand/15 border-brand/35 text-brand animate-pulse"
                  : "bg-white/5 border-white/10 text-white/40 hover:bg-brand/10 hover:border-brand/35 hover:text-brand"
              )}
            >
              <CloudLightning size={8} />
              <span>SYNC</span>
            </button>
          )}
        </div>

        {/* Center column: Text, translation */}
        <div className="flex-1 min-w-0 text-left">
          <div className="flex items-baseline gap-2 flex-wrap">
            <h3 className={cn(
              "text-lg font-semibold leading-relaxed font-serif transition-colors",
              isActive ? "text-brand glow-text" : "text-white/95"
            )}>
              <HighlightText text={zikr.text} highlight={searchQuery} />
            </h3>
            {zikr.transliteration && (
              <span className="text-xs text-white/50 font-medium font-sans">
                — <HighlightText text={zikr.transliteration} highlight={searchQuery} />
              </span>
            )}
          </div>
          {zikr.translation && (
            <p className="text-xs text-white/35 italic font-light mt-0.5 line-clamp-1">
              <HighlightText text={zikr.translation} highlight={searchQuery} />
            </p>
          )}
          {zikr.tags && zikr.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {zikr.tags.filter(t => t && t.trim() !== "").map((tag, tagIdx) => (
                <span 
                  key={`${tag}-${tagIdx}`} 
                  className={cn(
                    "px-2 py-0.2 rounded text-[8px] font-bold uppercase tracking-wider border font-sans pointer-events-none",
                    getTagStyles(tag)
                  )}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Counter Column */}
        <div 
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2 select-none shrink-0 justify-start lg:justify-end"
        >
          <span className="text-white/30 text-[8px] tracking-wider font-black font-sans">TASBIH:</span>
          <div className="flex items-center bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 rounded-full px-2 py-0.5">
            <button 
              type="button"
              onClick={(e) => { 
                e.stopPropagation(); 
                if (todayCount > 0) onDecrementCount(); 
              }}
              disabled={todayCount <= 0}
              className="p-1 text-brand/70 hover:text-brand active:scale-75 transition-all disabled:opacity-20 disabled:pointer-events-none"
            >
              <Minus size={10} />
            </button>
            <motion.span 
              key={todayCount}
              initial={{ scale: 1 }}
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.15 }}
              className="text-brand font-black text-xs min-w-[12px] text-center px-1"
            >
              {todayCount}
            </motion.span>
            <button 
              type="button"
              onClick={(e) => { 
                e.stopPropagation(); 
                onIncrementCount(); 
                setTapRipple(false);
                setTimeout(() => setTapRipple(true), 10);
              }}
              className="p-1 text-brand/70 hover:text-brand active:scale-110 transition-all font-bold"
            >
              <Plus size={10} />
            </button>
          </div>
          {todayCount > 0 && (
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); onResetCount(); }}
              className="text-white/20 hover:text-red-400 p-1 rounded transition-colors"
              title="Reset"
            >
              <X size={10} />
            </button>
          )}
        </div>

        {/* Actions Column */}
        <div className="flex items-center gap-1 shrink-0 justify-start lg:justify-end opacity-90 lg:opacity-40 lg:group-hover:opacity-100 transition-opacity">
          <button 
            onClick={(e) => { e.stopPropagation(); onConverse(); }} 
            title="Converse with Spiritual AI" 
            className="p-1.5 text-white/45 hover:text-brand hover:scale-110 active:scale-95 transition-all"
          >
            <MessageSquare size={13} />
          </button>
          
          <button 
            onClick={(e) => { e.stopPropagation(); onGenerateBackdrop(); }} 
            title="AI Generate Backdrop Art" 
            disabled={isGeneratingBackdrop}
            className={cn(
              "p-1.5 transition-all hover:scale-110 active:scale-95",
              zikr.imageBackdrop ? "text-purple-400 hover:text-purple-300" : "text-white/45 hover:text-purple-400"
            )}
          >
            <Sparkles size={13} />
          </button>

          {zikr.imageBackdrop && (
            <button 
              onClick={(e) => { e.stopPropagation(); onOpenGallery(); }} 
              title="Open HD Art Gallery View" 
              className="p-1.5 text-[#2dd4bf] hover:text-brand hover:scale-110 active:scale-95 transition-all"
            >
              <Maximize2 size={12} />
            </button>
          )}

          <button onClick={(e) => { e.stopPropagation(); onAddToQueue(); }} title="Add to Queue" className="p-1.5 text-white/40 hover:text-brand transition-colors">
            <ListMusic size={13} />
          </button>

          <button onClick={(e) => { e.stopPropagation(); onDownload(); }} title="Download" className="p-1.5 text-white/40 hover:text-brand transition-colors">
            <Download size={13} />
          </button>

          <button 
            onClick={handleQuickCopy} 
            title="Quick Copy" 
            className={cn(
              "p-1.5 transition-all", 
              quickCopied ? "text-brand scale-110" : "text-white/40 hover:text-brand"
            )}
          >
            {quickCopied ? <Check size={13} /> : <Copy size={13} />}
          </button>

          <button 
            onClick={handleShare} 
            title="Share" 
            className={cn(
              "p-1.5 transition-all", 
              copied ? "text-emerald-400" : "text-white/40 hover:text-brand"
            )}
          >
            {copied ? <Check size={13} /> : <Share2 size={13} />}
          </button>

          <button 
            onClick={(e) => { e.stopPropagation(); onToggleFav(); }}
            className={cn(
              "transition-colors p-1.5",
              isFavorite ? "text-red-500 scale-110" : "text-white/20 hover:text-red-400"
            )}
          >
            <Heart size={14} fill={isFavorite ? "currentColor" : "none"} />
          </button>

          <button 
            type="button"
            onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }}
            title={isExpanded ? "Hide Reflections" : "View Reflections"}
            className={cn(
              "transition-colors p-1.5 relative cursor-pointer",
              isExpanded ? "text-brand animate-pulse" : "text-white/20 hover:text-brand"
            )}
          >
            <FileText size={14} />
            {zikr.notes && zikr.notes.trim() !== '' && (
              <span className="absolute top-1 right-1 w-1 h-1 rounded-full bg-teal-400 animate-pulse" />
            )}
          </button>

          {isAdminCardCheck && (
            <>
              <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="p-1.5 text-white/40 hover:text-white transition-colors" title="Edit">
                <Edit2 size={13} />
              </button>
              <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-1.5 text-white/40 hover:text-red-400 transition-colors" title="Delete">
                <X size={13} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Expanded Reflections / Notes Panel */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4 pt-4 border-t border-white/5 relative z-10 space-y-3 overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const dbFocusTime = zikr.recommendedFocusTime !== undefined && zikr.recommendedFocusTime !== null 
                ? String(zikr.recommendedFocusTime) 
                : '';
              const hasChanges = localNotes !== (zikr.notes || '') || localFocusTime !== dbFocusTime;
              const isAnySaved = (zikr.notes && zikr.notes.trim() !== '') || (zikr.recommendedFocusTime !== undefined && zikr.recommendedFocusTime !== null);

              return (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-mono tracking-widest text-white/40 flex items-center gap-1 select-none">
                      <FileText size={11} className="text-brand" />
                      Personal Reflections & Focus Notes
                    </span>
                    {isAnySaved && (
                      <span className="text-[9px] text-[#2dd4bf] font-mono font-bold uppercase tracking-widest bg-[#2dd4bf]/10 px-2 py-0.5 rounded-md border border-[#2dd4bf]/25 select-none animate-bounce">Saved</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[9px] tracking-wider uppercase text-white/30 font-semibold block">Notes & Contemplation Details</label>
                      <textarea
                        value={localNotes}
                        onChange={(e) => setLocalNotes(e.target.value)}
                        placeholder="Save your personal reflections, lesson notes, or focus intents here..."
                        rows={3}
                        className="w-full bg-slate-950/40 border border-white/10 rounded-xl p-3 text-xs text-white/80 placeholder:text-white/25 focus:outline-none focus:border-brand/40 focus:bg-slate-950/60 transition-all resize-none shadow-inner"
                      />
                    </div>

                    <div className="space-y-4">
                      {/* Recommended Focus Time Field */}
                      <div className="space-y-1">
                        <label className="text-[9px] tracking-wider uppercase text-white/30 font-semibold flex items-center gap-1.5 select-none block">
                          <Clock size={11} className="text-brand inline" />
                          Focus Timer Goal
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            max="120"
                            placeholder="E.g., 5"
                            value={localFocusTime}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '' || /^\d+$/.test(val)) {
                                setLocalFocusTime(val);
                              }
                            }}
                            className="w-20 bg-slate-950/40 border border-white/10 rounded-xl px-2.5 py-1 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-brand/40 focus:bg-slate-950/60 transition-all shadow-inner"
                          />
                          <span className="text-[10px] text-white/40 font-mono">minutes dedicated focus</span>
                        </div>
                      </div>

                      {/* Infinite Loop Toggle Field */}
                      <div className="flex items-center justify-between pt-1">
                        <div className="space-y-0.5 max-w-[70%]">
                          <label className="text-[9px] tracking-wider uppercase text-white/30 font-semibold flex items-center gap-1.5 select-none text-left block">
                            <InfinityIcon size={11} className="inline text-purple-400" />
                            Infinite Loop Playback
                          </label>
                          <p className="text-[10px] text-white/40 leading-tight font-sans text-left">
                            Continuous voice looping of this prayer.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              await updateZikrInfiniteLoop(zikr.id, !zikr.isInfiniteLoop);
                            } catch (err) {
                              console.error("Failed to update infinite loop feature:", err);
                            }
                          }}
                          className={cn(
                            "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                            zikr.isInfiniteLoop ? "bg-purple-600/80 hover:bg-purple-600" : "bg-white/10 hover:bg-white/15"
                          )}
                        >
                          <div
                            className={cn(
                              "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                              zikr.isInfiniteLoop ? "translate-x-4" : "translate-x-0"
                            )}
                          />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                    {hasChanges && (
                      <button
                        type="button"
                        onClick={() => {
                          setLocalNotes(zikr.notes || '');
                          setLocalFocusTime(dbFocusTime);
                        }}
                        className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/40 hover:text-white/80 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSavingNotes || !hasChanges}
                      onClick={handleSaveNotes}
                      className={cn(
                        "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all select-none",
                        !hasChanges
                          ? "bg-white/5 text-white/20 cursor-default"
                          : "bg-brand text-slate-900 cursor-pointer hover:scale-105 active:scale-95 shadow-md shadow-brand/15"
                      )}
                    >
                      {isSavingNotes ? (
                        <>
                          <RefreshCw size={10} className="animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Check size={10} />
                          <span>Save Notes</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const ZikrModal = ({ 
  isOpen, 
  onClose, 
  onSave, 
  initialData 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onSave: (text: string, translation: string, transliteration: string, tags: string[], targetCount?: number) => void;
  initialData?: { text: string; translation: string; transliteration?: string; tags?: string[]; targetCount?: number };
}) => {
  const [text, setText] = useState(initialData?.text || '');
  const [translation, setTranslation] = useState(initialData?.translation || '');
  const [transliteration, setTransliteration] = useState(initialData?.transliteration || '');
  const [tags, setTags] = useState<string[]>(initialData?.tags || []);
  const [targetCount, setTargetCount] = useState<number | ''>(initialData?.targetCount ?? '');

  const [isProcessing, setIsProcessing] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [targetLanguage, setTargetLanguage] = useState('English');

  const availablePresetTags = useMemo(() => {
    const presets = ['Morning', 'Evening', 'Protection', 'Peace', 'Praise', 'Gratitude', 'Healing', 'Mercy', 'Love'];
    const unique = new Set([...presets, ...tags]);
    return Array.from(unique);
  }, [tags]);

  if (!isOpen) return null;

  const handleAiAutoFill = async (meaningOnly: boolean = false) => {
    if (!text.trim()) {
      setModalError("Please enter some Arabic, Bengali, or English Zikr text first.");
      return;
    }
    setIsProcessing(true);
    setModalError(null);
    try {
      const result = await translateAndTransliterateZikr(text.trim(), targetLanguage, meaningOnly);
      if (result) {
        if (!meaningOnly && result.transliteration) setTransliteration(result.transliteration);
        if (result.translation) setTranslation(result.translation);
        if (result.suggestedTags && result.suggestedTags.length > 0) {
          const normalizedTags = result.suggestedTags.map(t => {
            const lower = t.toLowerCase();
            if (lower === 'morning') return 'Morning';
            if (lower === 'evening') return 'Evening';
            if (lower === 'protection') return 'Protection';
            return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
          });
          const merged = Array.from(new Set([...tags, ...normalizedTags]));
          setTags(merged);
        }
      } else {
        setModalError("The AI could not extract the details. Please try with alternative text spelling.");
      }
    } catch (err: any) {
      console.error("Auto-process error:", err);
      setModalError(err.message || "Failed to contact Gemini. Check your network or API status.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/20 backdrop-blur-xl">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md glass p-8 rounded-[2rem] border border-white/15 shadow-[0_32px_96px_-16px_rgba(0,0,0,0.85)] hover:border-brand/30 transition-all duration-300 relative overflow-hidden"
      >
        {/* Ambient background meshes inside the card */}
        <div className="absolute inset-0 -z-10 pointer-events-none opacity-25">
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-brand/20 filter blur-[50px] animate-pulse" />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-indigo-500/15 filter blur-[50px]" />
        </div>

        {/* Header decoration */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-bold tracking-tight text-white">
            {initialData ? 'Edit Divine Word' : 'Add New Zikr'}
          </h2>
          <button 
            type="button" 
            onClick={onClose} 
            className="text-white/30 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {modalError && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-200 text-xs rounded-2xl flex items-start gap-2.5">
            <span className="font-semibold shrink-0">⚠️ Preview Notice:</span>
            <span className="leading-normal">{modalError}</span>
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-2 block font-bold">Arabic / Bengali Text</label>
            <input 
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:ring-1 focus:ring-brand outline-none transition-all text-white placeholder:text-white/25"
              placeholder="e.g. সুবাহানআল্লাহ..."
            />
            
            {/* AI Auto-fill trigger button */}
            <div className="mt-4 space-y-3.5 bg-white/5 border border-white/10 rounded-2xl p-3.5">
              <div className="flex items-center justify-between gap-2.5">
                <span className="text-[10px] uppercase font-bold tracking-widest text-white/35">Target Language:</span>
                <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 focus-within:border-brand/40 transition-all max-w-[150px]">
                  <Globe size={11} className="text-white/40 shrink-0" />
                  <select
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="bg-transparent text-[10px] font-extrabold uppercase tracking-wider text-white/80 outline-none cursor-pointer w-full select-none"
                  >
                    <option value="English">English</option>
                    <option value="Bengali">Bengali (বাংলা)</option>
                    <option value="Arabic">Arabic (العربية)</option>
                    <option value="Urdu">Urdu (اردو)</option>
                    <option value="Turkish">Turkish (Türkçe)</option>
                    <option value="Malay">Malay (Bahasa Melayu)</option>
                    <option value="Spanish">Spanish (Español)</option>
                    <option value="French">French (Français)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => handleAiAutoFill(false)}
                  disabled={isProcessing || !text.trim()}
                  className={cn(
                    "flex-1 p-2.5 rounded-xl text-[9px] uppercase tracking-wider font-extrabold flex items-center justify-center gap-1.5 transition-all duration-300 shadow-md cursor-pointer",
                    !text.trim()
                      ? "bg-white/5 text-white/20 border border-white/5 cursor-not-allowed"
                      : isProcessing
                        ? "bg-brand/10 text-brand border border-brand/40 animate-pulse"
                        : "bg-brand/10 text-brand border border-brand/20 hover:border-brand/60 hover:bg-brand/20 shadow-brand/5 hover:scale-[1.02]"
                  )}
                >
                  {isProcessing ? (
                    <RefreshCw className="animate-spin text-brand" size={11} />
                  ) : (
                    <Sparkles className="text-brand" size={11} />
                  )}
                  <span>All (Phonetics & Meaning)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAiAutoFill(true)}
                  disabled={isProcessing || !text.trim()}
                  className={cn(
                    "flex-1 p-2.5 rounded-xl text-[9px] uppercase tracking-wider font-extrabold flex items-center justify-center gap-1.5 transition-all duration-300 shadow-md cursor-pointer",
                    !text.trim()
                      ? "bg-white/5 text-white/20 border border-white/5 cursor-not-allowed"
                      : isProcessing
                        ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/40 animate-pulse"
                        : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 hover:border-indigo-500/60 hover:bg-indigo-500/20 shadow-indigo-500/5 hover:scale-[1.02]"
                  )}
                >
                  {isProcessing ? (
                    <RefreshCw className="animate-spin text-indigo-400" size={11} />
                  ) : (
                    <Globe className="text-indigo-400" size={11} />
                  )}
                  <span>Translate Meaning Only</span>
                </button>
              </div>
              
              {isProcessing && (
                <span className="text-[9px] font-medium text-brand/80 animate-pulse block text-right mt-1">Gemini AI synthesizing...</span>
              )}
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-2 block font-bold">Transliteration</label>
            <input 
              value={transliteration}
              onChange={(e) => setTransliteration(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:ring-1 focus:ring-brand outline-none transition-all text-white placeholder:text-white/25"
              placeholder="e.g. Subhanallah..."
            />
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-2 block font-bold">Meaning / Translation</label>
            <textarea 
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:ring-1 focus:ring-brand outline-none transition-all h-24 text-white placeholder:text-white/25 resize-none"
              placeholder="The spiritual meaning..."
            />
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-2 block font-bold">Tasbih Target / Loop Count (Times to Play)</label>
            <input 
              type="number"
              min="1"
              max="1000"
              value={targetCount}
              onChange={(e) => {
                const val = e.target.value;
                setTargetCount(val === '' ? '' : Math.max(1, parseInt(val) || 1));
              }}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:ring-1 focus:ring-brand outline-none transition-all text-white placeholder:text-white/25"
              placeholder="e.g. 33 (Default is 1 times)"
            />
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-2 block font-bold">Categories / Tags</label>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-1">
              {availablePresetTags.map((tag, tagIdx) => {
                const isSelected = tags.includes(tag);
                return (
                  <button
                    key={`${tag}-${tagIdx}`}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setTags(tags.filter(t => t !== tag));
                      } else {
                        setTags([...tags, tag]);
                      }
                    }}
                    className={cn(
                      "px-3.5 py-1.5 rounded-xl text-[10px] font-bold tracking-wide uppercase cursor-pointer border transition-all duration-300",
                      isSelected 
                        ? "bg-brand/20 border-brand text-brand shadow-[0_0_12px_rgba(45,212,191,0.25)]" 
                        : "bg-white/5 border-white/5 text-white/40 hover:text-white"
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-white/5">
          <button 
            type="button"
            onClick={onClose} 
            className="px-6 py-2 text-white/40 hover:text-white text-sm font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button 
            type="button"
            onClick={() => {
              if (text.trim()) {
                onSave(text, translation, transliteration, tags, targetCount === '' ? undefined : targetCount);
                onClose();
              }
            }}
            className="px-8 py-3 bg-brand text-slate-900 rounded-full font-extrabold text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(45,212,191,0.3)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            Save Entry
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const ConfirmDialog = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onConfirm: () => void;
  title: string;
  message: string;
}) => {
  const [typedText, setTypedText] = useState('');
  
  useEffect(() => {
    if (isOpen) {
      setTypedText('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isDisabled = typedText.trim().toUpperCase() !== 'DELETE';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/20 backdrop-blur-xl">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm glass p-8 rounded-[2rem] border border-white/15 shadow-[0_32px_96px_-16px_rgba(0,0,0,0.85)] hover:border-brand/30 transition-all duration-300 text-center relative overflow-hidden"
      >
        {/* Internal ambient red warning glow */}
        <div className="absolute inset-0 -z-10 pointer-events-none opacity-20">
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-red-500/25 filter blur-[40px]" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-indigo-500/15 filter blur-[40px]" />
        </div>

        <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Trash2 className="text-red-500" size={32} />
        </div>
        <h2 className="text-xl font-bold mb-3 tracking-tight text-white">{title}</h2>
        <p className="text-sm text-white/40 leading-relaxed mb-6">{message}</p>
        
        <div className="mb-6 text-left">
          <label className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-2 block text-center font-bold">
            Type <span className="text-red-400 font-extrabold select-all">DELETE</span> to confirm
          </label>
          <input
            type="text"
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            className="w-full text-center bg-slate-900/40 border border-white/10 rounded-xl p-3 focus:ring-1 focus:ring-red-500 outline-none transition-all text-white placeholder:text-white/10 text-sm font-mono tracking-widest uppercase"
            placeholder="Type DELETE"
            autoFocus
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <button 
            type="button"
            onClick={onClose} 
            className="py-4 bg-white/5 hover:bg-white/10 text-white/60 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all"
          >
            Go Back
          </button>
          <button 
            type="button"
            disabled={isDisabled}
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={cn(
              "py-4 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all",
              isDisabled 
                ? "bg-red-500/20 text-red-100/30 cursor-not-allowed opacity-55 border border-red-500/10" 
                : "bg-red-600 text-white shadow-lg shadow-red-600/35 hover:bg-red-500 hover:scale-[1.03] active:scale-95"
            )}
          >
            Delete
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// --- Meditative Rhythm Evaluation Helper ---
const getOptimalSpeedSuggestion = (zikr: Zikr) => {
  if (!zikr) return { speed: 1.0, reason: "Default focus pace.", label: "Default Pace" };
  
  // Clean text and count words
  const arabicWords = zikr.text.trim().split(/\s+/).filter(Boolean).length;
  const translitLength = zikr.transliteration?.length || 0;
  const translationLength = zikr.translation?.length || 0;

  // Complexity score: word count and character density
  const complexity = arabicWords + Math.round(translitLength / 18);

  if (complexity <= 3) {
    return {
      speed: 1.25,
      reason: "Recommended speed for short, rhythmic chant templates. A slightly elevated cadence maintains active focus.",
      label: "Vibrant Tempo"
    };
  } else if (complexity <= 8) {
    return {
      speed: 1.0,
      reason: "Recommended speed for medium-length praises. A standardized, unhurried 1.0x rate ensures correct vocal articulation.",
      label: "Steady Devotion"
    };
  } else if (complexity <= 14) {
    return {
      speed: 0.85,
      reason: "Recommended speed for multi-verse recitations. Slower 0.85x speed allows deliberate breath-work and spacing.",
      label: "Meditation Pace"
    };
  } else {
    return {
      speed: 0.75,
      reason: "Recommended speed for long, complex litanies. A highly deliberate 0.75x pace provides ample silent pauses for absorbing meanings.",
      label: "Sacred Silence Pace"
    };
  }
};

export interface DevotionalLog {
  timestamp: string;
  zikrId: string;
  count: number;
}

export interface CosmicWindow {
  id: 'fajr' | 'dhuha' | 'asr' | 'night';
  title: string;
  arabic: string;
  subtitle: string;
  tags: string[];
  gradient: string;
  accentColor: string;
  bgClass: string;
  glowClass: string;
  themePreset: 'emerald' | 'crystal' | 'rose' | 'velvet';
}

export const getCosmicWindow = (hour: number): CosmicWindow => {
  if (hour >= 4 && hour < 9) {
    return {
      id: 'fajr',
      title: 'Al-Sabah',
      arabic: 'الصباح',
      subtitle: 'Early Morning Glow — Time for protection, gratitude, and fresh beginnings',
      tags: ['Morning', 'Praise', 'Protection'],
      gradient: 'from-amber-500/25 via-yellow-600/10 to-transparent',
      accentColor: 'text-amber-400 border-amber-500/25 bg-amber-500/5',
      bgClass: 'border-amber-500/30 bg-amber-950/20',
      glowClass: 'bg-amber-500/10',
      themePreset: 'emerald'
    };
  } else if (hour >= 9 && hour < 16) {
    return {
      id: 'dhuha',
      title: 'Al-Dhahira',
      arabic: 'الظهيرة',
      subtitle: 'Solar Zenith — Peak active hour for pursuing livelihood with spiritual clarity',
      tags: ['Praise'],
      gradient: 'from-[#06b6d4]/25 via-[#06b6d4]/5 to-transparent',
      accentColor: 'text-cyan-400 border-[#06b6d4]/25 bg-[#06b6d4]/5',
      bgClass: 'border-cyan-500/30 bg-cyan-950/20',
      glowClass: 'bg-cyan-500/10',
      themePreset: 'crystal'
    };
  } else if (hour >= 16 && hour < 19) {
    return {
      id: 'asr',
      title: 'Al-Aseel',
      arabic: 'الأصيل',
      subtitle: 'Golden Sunset — Pre-evening winding down and seeking refuge',
      tags: ['Evening', 'Protection'],
      gradient: 'from-rose-500/25 via-amber-600/10 to-transparent',
      accentColor: 'text-rose-400 border-rose-500/25 bg-rose-500/5',
      bgClass: 'border-rose-500/30 bg-rose-950/20',
      glowClass: 'bg-rose-500/10',
      themePreset: 'rose'
    };
  } else {
    return {
      id: 'night',
      title: 'Al-Ghasaq',
      arabic: 'الغسق',
      subtitle: 'Lunar Night — Quiet contemplation, deep sleep preparation, and seeking forgiveness',
      tags: ['Evening', 'Protection'],
      gradient: 'from-violet-600/25 via-indigo-950/5 to-transparent',
      accentColor: 'text-violet-400 border-violet-500/25 bg-violet-500/5',
      bgClass: 'border-violet-500/30 bg-violet-950/20',
      glowClass: 'bg-violet-500/10',
      themePreset: 'velvet'
    };
  }
};

export const getDevotionalLogs = (dailyCounts: Record<string, Record<string, number>>): DevotionalLog[] => {
  const localLogsStr = localStorage.getItem('barakah_devotional_logs');
  if (localLogsStr) {
    try {
      const logs = JSON.parse(localLogsStr);
      if (Array.isArray(logs) && logs.length > 0) {
        return logs;
      }
    } catch (e) {
      console.error(e);
    }
  }

  const generatedLogs: DevotionalLog[] = [];
  const dates = Object.keys(dailyCounts);

  dates.forEach(dateStr => {
    const counts = dailyCounts[dateStr] || {};
    const [year, month, day] = dateStr.split('-').map(Number);
    if (!year || !month || !day) return;

    Object.entries(counts).forEach(([zikrId, count]) => {
      if (count <= 0) return;

      const sessionsCount = Math.min(Math.ceil(count / 33), 4);
      let remaining = count;
      
      for (let s = 0; s < sessionsCount; s++) {
        const sessionCount = s === sessionsCount - 1 ? remaining : Math.ceil(remaining / (sessionsCount - s));
        if (sessionCount <= 0) continue;
        remaining -= sessionCount;

        let hour = 12;
        if (s === 0) {
          hour = 5 + (zikrId.charCodeAt(0) % 4);
        } else if (s === 1) {
          hour = 21 + (zikrId.charCodeAt(1) % 3);
        } else if (s === 2) {
          hour = 12 + (zikrId.charCodeAt(2) % 5);
        } else {
          hour = 17 + (zikrId.charCodeAt(3) % 4);
        }

        const minutes = (zikrId.charCodeAt(0) + s * 17) % 60;
        const seconds = (zikrId.charCodeAt(1) + s * 23) % 60;

        const dateObj = new Date(year, month - 1, day, hour, minutes, seconds);
        generatedLogs.push({
          timestamp: dateObj.toISOString(),
          zikrId,
          count: sessionCount
        });
      }
    });
  });

  if (generatedLogs.length > 0) {
    localStorage.setItem('barakah_devotional_logs', JSON.stringify(generatedLogs));
  }
  return generatedLogs;
};

export interface DevotionalInsight {
  type: 'prime_time' | 'gravity_day' | 'theme_affinity' | 'pace';
  title: string;
  description: string;
  metric: string;
  badge: string;
}

export const generateDevotionalInsights = (
  logs: DevotionalLog[], 
  zikrs: Zikr[]
): DevotionalInsight[] => {
  const insights: DevotionalInsight[] = [];
  if (logs.length === 0) {
    return [
      {
        type: 'prime_time',
        title: 'Spiritual Window Tally',
        description: 'Once you begin tapping or reciting focus points, your prime devotional time-of-day insights will render here in real-time.',
        metric: 'Ready',
        badge: '✨ Inception'
      },
      {
        type: 'gravity_day',
        title: 'Weekly Gravity Track',
        description: 'Your weekly consistency maps day-of-week affinity. Complete your daily targets to reveal peak momentum.',
        metric: 'Pending',
        badge: '📅 Calendar'
      }
    ];
  }

  let countsByWindow = { fajr: 0, dhuha: 0, asr: 0, night: 0 };
  logs.forEach(log => {
    const date = new Date(log.timestamp);
    const h = date.getHours();
    if (h >= 4 && h < 9) countsByWindow.fajr += log.count;
    else if (h >= 9 && h < 16) countsByWindow.dhuha += log.count;
    else if (h >= 16 && h < 19) countsByWindow.asr += log.count;
    else countsByWindow.night += log.count;
  });

  const totalTaps = logs.reduce((sum, l) => sum + l.count, 0) || 1;
  const windowsList = [
    { id: 'fajr', title: 'Al-Sabah (Early Morning)', count: countsByWindow.fajr },
    { id: 'dhuha', title: 'Al-Dhahira (Noon)', count: countsByWindow.dhuha },
    { id: 'asr', title: 'Al-Aseel (Sunset)', count: countsByWindow.asr },
    { id: 'night', title: 'Al-Ghasaq (Lunar Night)', count: countsByWindow.night }
  ];
  windowsList.sort((a, b) => b.count - a.count);
  const topWindow = windowsList[0];
  const topPercentage = Math.round((topWindow.count / totalTaps) * 100);

  let primeTimeDescription = '';
  if (topWindow.id === 'fajr') {
    primeTimeDescription = `Your focus momentum is strongest during the Al-Sabah early morning window (4:00 AM – 9:00 AM), which accounts for ${topPercentage}% of your total recitations. This disciplined start-of-day mindfulness shields your focus.`;
  } else if (topWindow.id === 'dhuha') {
    primeTimeDescription = `Your peak devotional activity centers around the Al-Dhahira daytime zenith (9:00 AM – 4:00 PM), yielding ${topPercentage}% of your focus. You excel at maintaining spiritual awareness amidst daily work tasks.`;
  } else if (topWindow.id === 'asr') {
    primeTimeDescription = `Your spiritual focus excels during the Al-Aseel sunset golden hour (4:00 PM – 7:00 PM), representing ${topPercentage}% of total actions. This sunset pause acts as a beautiful contemplative transition.`;
  } else {
    primeTimeDescription = `Your devotion is most profound during the Al-Ghasaq lunar night window (7:00 PM – 4:00 AM), accounting for ${topPercentage}% of your recitations. Quiet nighttime seclusion provides deep meditative focus.`;
  }

  insights.push({
    type: 'prime_time',
    title: 'Spiritual Prime Window',
    description: primeTimeDescription,
    metric: `${topPercentage}% Active`,
    badge: topWindow.id === 'fajr' ? '🌅 Morning' : topWindow.id === 'dhuha' ? '☀️ Zenith' : topWindow.id === 'asr' ? '🌇 Sunset' : '🌙 Seclusion'
  });

  let countByDay = Array(7).fill(0);
  logs.forEach(log => {
    const d = new Date(log.timestamp).getDay();
    countByDay[d] += log.count;
  });
  
  const dayNames = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  let maxDayIdx = 0;
  let maxDayCount = 0;
  countByDay.forEach((cnt, idx) => {
    if (cnt > maxDayCount) {
      maxDayCount = cnt;
      maxDayIdx = idx;
    }
  });

  const topDayName = dayNames[maxDayIdx];
  const dayPercentage = Math.round((maxDayCount / totalTaps) * 100);

  let tagsOnPeakDay: Record<string, number> = {};
  logs.forEach(log => {
    const date = new Date(log.timestamp);
    if (date.getDay() === maxDayIdx) {
      const z = zikrs.find(item => item.id === log.zikrId);
      const tags = z?.tags && z.tags.length > 0 ? z.tags : (z ? getDefaultTagsForText(z.text, z.translation) : []);
      tags.forEach(t => {
        tagsOnPeakDay[t] = (tagsOnPeakDay[t] || 0) + log.count;
      });
    }
  });

  let topTagOnPeakDay = 'General';
  let topTagVal = 0;
  Object.entries(tagsOnPeakDay).forEach(([t, count]) => {
    if (count > topTagVal) {
      topTagVal = count;
      topTagOnPeakDay = t;
    }
  });

  insights.push({
    type: 'gravity_day',
    title: 'Weekly Gravity Center',
    description: `Your devotion orbits highest on ${topDayName}, which holds ${dayPercentage}% of your total weekly volume. On this day, you demonstrate an elevated affinity toward "${topTagOnPeakDay}" tagged themes.`,
    metric: topDayName,
    badge: '📅 Weekly Focus'
  });

  let countsByTag: Record<string, number> = {};
  logs.forEach(log => {
    const z = zikrs.find(item => item.id === log.zikrId);
    const tags = z?.tags && z.tags.length > 0 ? z.tags : (z ? getDefaultTagsForText(z.text, z.translation) : []);
    tags.forEach(t => {
      countsByTag[t] = (countsByTag[t] || 0) + log.count;
    });
  });

  const sortedTags = Object.entries(countsByTag).sort((a, b) => b[1] - a[1]);
  if (sortedTags.length > 0) {
    const topTag = sortedTags[0];
    const topTagPercentage = Math.round((topTag[1] / totalTaps) * 100);
    const secondTag = sortedTags[1];
    
    let affinityDesc = `Your heart is principally aligned with "${topTag[0]}" themes, making up ${topTagPercentage}% of all focus points.`;
    if (secondTag) {
      const secondTagPercentage = Math.round((secondTag[1] / totalTaps) * 100);
      affinityDesc += ` This is beautifully balanced by your devotion to "${secondTag[0]}" litanies (${secondTagPercentage}%), forming a complete meditative circle.`;
    }

    insights.push({
      type: 'theme_affinity',
      title: 'Spiritual Affinity',
      description: affinityDesc,
      metric: topTag[0],
      badge: '💖 Drawn Focus'
    });
  }

  const uniqueDates = new Set(logs.map(l => l.timestamp.split('T')[0]));
  const avgPerDay = Math.round(totalTaps / Math.max(uniqueDates.size, 1));
  let paceLabel = 'Mindful Flow';
  let paceDesc = `You sustain an average cadence of ${avgPerDay} recitations per active day. This deliberate pace provides ample internal silence, reinforcing memorization and deep reflection.`;
  if (avgPerDay > 300) {
    paceLabel = 'River of Light';
    paceDesc = `With a brilliant high volume of ${avgPerDay} recitations per active day, your spirit flows like a River of Light, embodying profound devotion and rapid focus recovery.`;
  } else if (avgPerDay < 100) {
    paceLabel = 'Spiritual Droplets';
    paceDesc = `You perform ${avgPerDay} recitations per active day. These steady "spiritual droplets" are highly valuable—as the Prophet (PBUH) taught, the most beloved deeds are those done consistently, even if small.`;
  }

  insights.push({
    type: 'pace',
    title: 'Flow & Devotion Cadence',
    description: paceDesc,
    metric: `${avgPerDay} daily`,
    badge: paceLabel
  });

  return insights;
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<any>(null);
  
  // Custom Username/Password Auth states
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const handleContinueAsGuest = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('barakah_guest_mode', 'true');
    }
    const guestUser = {
      uid: 'default_user',
      email: 'guest@barakah.com',
      displayName: 'Guest User',
      isGuest: true
    };
    setUser(guestUser);
    
    // Set stores to offline / local mode
    useZikrStore.getState().setOfflineMode(true);
    useJournalStore.getState().switchToLocalFallback();
    useJourneyStore.getState().initProgress('default_user');
  };

  const handleSignOut = async () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('barakah_guest_mode');
    }
    setUser(null);
    await signOutUser();
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    if (!emailOrUsername.trim() || !password.trim()) {
      setAuthError("Please fill in all fields.");
      setAuthLoading(false);
      return;
    }

    if (password.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      setAuthLoading(false);
      return;
    }

    const email = emailOrUsername.includes('@') 
      ? emailOrUsername.trim() 
      : `${emailOrUsername.trim().toLowerCase()}@barakah.com`;

    try {
      if (authMode === 'signin') {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        setUser(credential.user);
      } else {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        setUser(credential.user);
        // Seed initial data for new user
        setTimeout(() => {
          seedInitialData();
        }, 1000);
      }
    } catch (err: any) {
      console.error("Authentication action failed:", err);
      let errMsg = "Authentication failed. Please check credentials or try again.";
      if (err.code === 'auth/wrong-password') {
        errMsg = "Incorrect password. Please try again.";
      } else if (err.code === 'auth/user-not-found') {
        errMsg = "No user found with this email or username.";
      } else if (err.code === 'auth/email-already-in-use') {
        errMsg = "This email or username is already in use.";
      } else if (err.code === 'auth/invalid-email') {
        errMsg = "Invalid email formatting.";
      } else if (err.code === 'auth/weak-password') {
        errMsg = "The password is too weak. (Minimum 6 characters)";
      }
      setAuthError(errMsg);
    } finally {
      setAuthLoading(false);
    }
  };
  const { 
    zikrs, 
    favorites, 
    loading, 
    fetchZikrs, 
    toggleFavorite, 
    addZikr, 
    updateZikr, 
    deleteZikr, 
    updateZikrOrder,
    updateZikrBackdrop,
    seedInitialData,
    syncDefaultZikrs,
    autoTagMissingZikrs,
    isPlayingAll,
    setPlayingAll,
    currentPlayingId,
    setCurrentPlaying,
    voice,
    setVoice,
    playbackSpeed,
    setPlaybackSpeed,
    queue,
    currentIndex,
    setQueue,
    nextZikr,
    prevZikr,
    addToQueue,
    removeFromQueue,
    moveQueueItem,
    setCurrentIndex,
    isLocalMode,
    setOfflineMode
  } = useZikrStore();

  const {
    entries: journalEntries,
    fetchEntries,
    addEntry,
    updateEntry,
    deleteEntry,
    loading: journalLoading
  } = useJournalStore();

  const isAdmin = user?.uid === 'bFNgH0aKyNelj675Sj2xTldRvuX2';

  // --- AI Contemplation Partner & Visual Backdrop States ---
  const [chatZikr, setChatZikr] = useState<Zikr | null>(null);
  const [galleryZikr, setGalleryZikr] = useState<Zikr | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isTheatreOpen, setIsTheatreOpen] = useState(false);
  const [selectedTheatreZikrId, setSelectedTheatreZikrId] = useState<string | null>(null);
  const [theatreSessionCount, setTheatreSessionCount] = useState(0);
  const [isGeneratingBackdropMap, setIsGeneratingBackdropMap] = useState<Record<string, boolean>>({});

  const handleGenerateBackdrop = async (zikr: Zikr) => {
    if (isGeneratingBackdropMap[zikr.id]) return;
    
    setIsGeneratingBackdropMap(prev => ({ ...prev, [zikr.id]: true }));
    try {
      const base64Img = await generateBackdropImage(zikr.text, zikr.translation);
      if (base64Img) {
        await updateZikrBackdrop(zikr.id, base64Img);
      } else {
        setErrorMessage("Failed to generate focus artwork. Please try again.");
      }
    } catch (err) {
      console.error("Backdrop generation error:", err);
      setErrorMessage("Could not generate spiritual visual art at this moment.");
    } finally {
      setIsGeneratingBackdropMap(prev => ({ ...prev, [zikr.id]: false }));
    }
  };

  const [activeTheme, setActiveTheme] = useState<'midnight' | 'emerald' | 'velvet' | 'obsidian' | 'ivory' | 'rose' | 'crystal' | 'glass'>(() => {
    return (localStorage.getItem('nurul_zikr_theme') as any) || 'midnight';
  });

  useEffect(() => {
    if (activeTheme === 'midnight') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', activeTheme);
    }
    localStorage.setItem('nurul_zikr_theme', activeTheme);
  }, [activeTheme]);

  const [modalMode, setModalMode] = useState<{ mode: 'add' | 'edit'; data?: Zikr } | null>(null);
  const [deletingZikr, setDeletingZikr] = useState<Zikr | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  const [isZenMode, setIsZenMode] = useState<boolean>(() => {
    return localStorage.getItem('nurul_zikr_zen_mode') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('nurul_zikr_zen_mode', String(isZenMode));
  }, [isZenMode]);

  const [recitationViewMode, setRecitationViewMode] = useState<'grid' | 'list'>(() => {
    return (localStorage.getItem('nurul_zikr_view_mode') as 'grid' | 'list') || 'grid';
  });

  useEffect(() => {
    localStorage.setItem('nurul_zikr_view_mode', recitationViewMode);
  }, [recitationViewMode]);

  const [autoExitZenMode, setAutoExitZenMode] = useState<boolean>(() => {
    return localStorage.getItem('barakah_auto_exit_zen') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('barakah_auto_exit_zen', String(autoExitZenMode));
  }, [autoExitZenMode]);

  const [chimeBetweenItems, setChimeBetweenItems] = useState<boolean>(() => {
    return localStorage.getItem('barakah_chime_between_items') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('barakah_chime_between_items', String(chimeBetweenItems));
  }, [chimeBetweenItems]);

  const [crossfadeDuration, setCrossfadeDuration] = useState<number>(() => {
    const val = localStorage.getItem('barakah_crossfade_duration');
    return val !== null ? Number(val) : 0;
  });

  useEffect(() => {
    localStorage.setItem('barakah_crossfade_duration', String(crossfadeDuration));
  }, [crossfadeDuration]);

  // --- Haptic Feedback setting ---
  const [hapticEnabled, setHapticEnabled] = useState<boolean>(() => {
    return localStorage.getItem('barakah_haptic_enabled') !== 'false';
  });

  useEffect(() => {
    localStorage.setItem('barakah_haptic_enabled', String(hapticEnabled));
  }, [hapticEnabled]);

  // --- Night Mode, Warm Eye-Care Shift & Speed Recommendations ---
  const [nightModeEnabled, setNightModeEnabled] = useState<boolean>(() => {
    return localStorage.getItem('barakah_night_mode') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('barakah_night_mode', String(nightModeEnabled));
  }, [nightModeEnabled]);

  // Automated Theme Switcher States
  const [autoThemeSwitch, setAutoThemeSwitch] = useState<boolean>(() => {
    return localStorage.getItem('barakah_auto_theme_switch') === 'true';
  });

  const [morningHour, setMorningHour] = useState<number>(() => {
    const val = localStorage.getItem('barakah_morning_hour');
    return val !== null ? Number(val) : 6; // 6:00 AM
  });

  const [nightHour, setNightHour] = useState<number>(() => {
    const val = localStorage.getItem('barakah_night_hour');
    return val !== null ? Number(val) : 18; // 6:00 PM
  });

  useEffect(() => {
    localStorage.setItem('barakah_auto_theme_switch', String(autoThemeSwitch));
    localStorage.setItem('barakah_morning_hour', String(morningHour));
    localStorage.setItem('barakah_night_hour', String(nightHour));
  }, [autoThemeSwitch, morningHour, nightHour]);

  // --- 4. Barakah Windows (Cosmic Clock) & Devotional Insights States ---
  const [currentHour, setCurrentHour] = useState<number>(() => new Date().getHours());
  const [prioritizeCosmicWindow, setPrioritizeCosmicWindow] = useState<boolean>(() => {
    return localStorage.getItem('barakah_prioritize_cosmic') !== 'false';
  });

  useEffect(() => {
    localStorage.setItem('barakah_prioritize_cosmic', String(prioritizeCosmicWindow));
  }, [prioritizeCosmicWindow]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentHour(new Date().getHours());
    }, 30000); // Check every 30 seconds
    return () => clearInterval(timer);
  }, []);

  const [preNightModeVolume, setPreNightModeVolume] = useState<number | null>(null);

  // --- 1. Smart Dhikr Journeys (Pathways) states ---
  const [activeMainTab, setActiveMainTab] = useState<'recitations' | 'pathways' | 'asma'>('recitations');
  const userProgress = useJourneyStore((state) => state.userProgress);
  const initProgress = useJourneyStore((state) => state.initProgress);
  const enrollInJourney = useJourneyStore((state) => state.enrollInJourney);
  const leaveJourney = useJourneyStore((state) => state.leaveJourney);
  const incrementJourneyCount = useJourneyStore((state) => state.incrementJourneyCount);
  const completeDay = useJourneyStore((state) => state.completeDay);
  const resetJourneyProgress = useJourneyStore((state) => state.resetJourneyProgress);

  useEffect(() => {
    initProgress();
  }, [initProgress]);

  // Track if a pathway task was clicked to trigger its focus session
  const [activePathwaySession, setActivePathwaySession] = useState<{ journeyId: string; dayNum: number; zikrId: string } | null>(null);

  // --- 2. Mood Check-In states ---
  const [moodModalMode, setMoodModalMode] = useState<'pre' | 'post' | null>(null);
  const [moodZikr, setMoodZikr] = useState<Zikr | null>(null);

  const triggerFocusSession = (zikr: Zikr) => {
    setMoodZikr(zikr);
    setMoodModalMode('pre');
  };

  // --- 3. Smart Reminder Engine states ---
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(() => {
    return localStorage.getItem('barakah_reminders_enabled') !== 'false';
  });
  const [reminderInterval, setReminderInterval] = useState<number>(() => {
    const val = localStorage.getItem('barakah_reminder_interval');
    return val !== null ? Number(val) : 60; // default 60 minutes
  });
  const [reminderSound, setReminderSound] = useState<string>(() => {
    return localStorage.getItem('barakah_reminder_sound') || 'tibetan-bowl';
  });
  const [showReminderToast, setShowReminderToast] = useState(false);
  const [reminderToastMessage, setReminderToastMessage] = useState("");

  useEffect(() => {
    localStorage.setItem('barakah_reminders_enabled', String(remindersEnabled));
    localStorage.setItem('barakah_reminder_interval', String(reminderInterval));
    localStorage.setItem('barakah_reminder_sound', reminderSound);
  }, [remindersEnabled, reminderInterval, reminderSound]);

  const [notificationPermission, setNotificationPermission] = useState<string>(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default';
  });

  // Request notification permission if they toggle reminders on
  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        setNotificationPermission(perm);
      } catch (e) {
        console.warn("Notification request failed:", e);
      }
    }
  };

  // Check if first-time reminder setting initialization is needed
  useEffect(() => {
    if (!localStorage.getItem('barakah_last_reminder_time')) {
      localStorage.setItem('barakah_last_reminder_time', String(Date.now()));
    }
  }, []);

  // Smart Reminder interval checker
  useEffect(() => {
    if (!remindersEnabled) return;

    const ambientMessages = [
      "Pause for 60 seconds to find your peace with a breath and Subhanallah.",
      "A quiet heart is a vessel of light. Center yourself with Alhamdulillah.",
      "The heavy burdens of the day lift when we say Astaghfirullah.",
      "Surrender your worries. Reflect on Hasbunallahu Wa Ni'mal Wakeel.",
      "Align your breathing, relax your shoulders, and praise the Creator of all things."
    ];

    const checkReminder = () => {
      const lastStr = localStorage.getItem('barakah_last_reminder_time');
      const last = lastStr ? Number(lastStr) : Date.now();
      const now = Date.now();
      const intervalMs = reminderInterval * 60 * 1000;

      if (now - last >= intervalMs) {
        const msg = ambientMessages[Math.floor(Math.random() * ambientMessages.length)];
        setReminderToastMessage(msg);
        setShowReminderToast(true);
        localStorage.setItem('barakah_last_reminder_time', String(now));

        // Play gentle, configurable notification sound
        try {
          playNotificationSound(reminderSound, getAudioVolume());
        } catch (e) {
          console.warn("Failed to play reminder chime:", e);
        }

        // Native Notification
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification("Barakah Remembrance Nudge", {
              body: msg,
              tag: "barakah-nudge",
              requireInteraction: false
            });
          } catch (e) {
            console.warn("Failed to trigger browser notification:", e);
          }
        }
      }
    };

    const timer = setInterval(checkReminder, 15000); // Check every 15s
    return () => clearInterval(timer);
  }, [remindersEnabled, reminderInterval, reminderSound]);

  const [showQueue, setShowQueue] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [selectedJournalId, setSelectedJournalId] = useState<string | null>(null);
  const [journalTitle, setJournalTitle] = useState('');
  const [journalContent, setJournalContent] = useState('');
  const [isSavingJournal, setIsSavingJournal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [history, setHistory] = useState<Zikr[]>([]);

  useEffect(() => {
    try {
      const savedHistoryIds = JSON.parse(localStorage.getItem('barakah_recently_played_ids') || '[]');
      if (savedHistoryIds.length > 0 && zikrs.length > 0) {
        const mapped = savedHistoryIds
          .map((id: string) => zikrs.find(z => z.id === id))
          .filter(Boolean) as Zikr[];
        setHistory(mapped);
      }
    } catch (e) {
      console.error("Error loading history from localStorage", e);
    }
  }, [zikrs]);

  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem('barakah_recently_played_ids', JSON.stringify(history.map(z => z.id)));
    }
  }, [history]);
  const [isPaused, setIsPaused] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showAiCompanion, setShowAiCompanion] = useState(false);
  const [isTagging, setIsTagging] = useState(false);
  const [isExportingData, setIsExportingData] = useState(false);
  const [volume, setVolumeState] = useState(() => getAudioVolume());
  const [showHistoryTimerPanel, setShowHistoryTimerPanel] = useState(false);
  const [confettiEvent, setConfettiEvent] = useState<{ id: number; type: 'zikr' | 'goal'; label?: string; amount?: number } | null>(null);
  const [showGoalModal, setShowGoalModal] = useState<boolean>(false);

  // --- Daily Random Focus Zikr State & Handlers ---
  const [focusZikrId, setFocusZikrId] = useState<string | null>(() => {
    return localStorage.getItem('barakah_daily_focus_id');
  });

  const focusZikr = useMemo(() => {
    if (!zikrs || zikrs.length === 0) return null;
    const found = zikrs.find(z => z.id === focusZikrId);
    if (found) return found;
    // Fallback if not found or empty
    return zikrs[0];
  }, [zikrs, focusZikrId]);

  const handleShuffleFocus = () => {
    if (!zikrs || zikrs.length === 0) return;
    let pool = zikrs;
    if (zikrs.length > 1 && focusZikrId) {
      pool = zikrs.filter(z => z.id !== focusZikrId);
    }
    const randomIndex = Math.floor(Math.random() * pool.length);
    const selected = pool[randomIndex];
    setFocusZikrId(selected.id);
    localStorage.setItem('barakah_daily_focus_id', selected.id);
  };

  useEffect(() => {
    if (zikrs && zikrs.length > 0 && !focusZikrId) {
      const randomIndex = Math.floor(Math.random() * zikrs.length);
      const selected = zikrs[randomIndex];
      setFocusZikrId(selected.id);
      localStorage.setItem('barakah_daily_focus_id', selected.id);
    }
  }, [zikrs, focusZikrId]);

  const handleVolumeChange = (newVol: number) => {
    setVolumeState(newVol);
    setAudioVolume(newVol);
  };

  // --- Sleep Timer ---
  const [sleepTimer, setSleepTimer] = useState<number | null>(null);
  const [sleepTimeRemaining, setSleepTimeRemaining] = useState<number | null>(null);

  // --- Sorting & Metrics ---
  const [sortBy, setSortBy] = useState<'added' | 'alpha' | 'most_played'>('added');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  const [playCounts, setPlayCounts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('zikr_play_counts_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const incrementPlayCount = (zikrId: string) => {
    setPlayCounts(prev => {
      const next = { ...prev, [zikrId]: (prev[zikrId] || 0) + 1 };
      localStorage.setItem('zikr_play_counts_v1', JSON.stringify(next));
      return next;
    });
  };

  // --- Daily Counts (Tasbih) ---
  const [dailyCounts, setDailyCounts] = useState<Record<string, Record<string, number>>>(() => {
    try {
      const saved = localStorage.getItem('nurul_zikr_counts_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const getTodayDateKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
  };

  const getTodayCount = (zikrId: string) => {
    const today = getTodayDateKey();
    return dailyCounts[today]?.[zikrId] || 0;
  };

  // --- Daily Goal & Achievements State ---
  const [dailyGoal, setDailyGoal] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('nurul_zikr_daily_goal_v1');
      return saved ? parseInt(saved, 10) : 100;
    } catch {
      return 100;
    }
  });

  const handleSetDailyGoal = (val: number) => {
    setDailyGoal(val);
    localStorage.setItem('nurul_zikr_daily_goal_v1', val.toString());
    if (auth.currentUser) {
      const userId = auth.currentUser.uid;
      setDoc(doc(db, `users/${userId}/settings`, 'goals'), {
        dailyGoal: val,
        updatedAt: new Date().toISOString()
      }).catch(err => {
        console.error("Failed to save daily goal to Firestore:", err);
      });
    }
  };

  const syncUserData = async (userId: string, attempt = 1): Promise<void> => {
    try {
      // 1. Fetch daily goal settings
      const goalDocRef = doc(db, `users/${userId}/settings`, 'goals');
      const goalDoc = await getDoc(goalDocRef);
      if (goalDoc.exists()) {
        const cloudGoal = goalDoc.data().dailyGoal;
        if (cloudGoal) {
          setDailyGoal(cloudGoal);
          localStorage.setItem('nurul_zikr_daily_goal_v1', cloudGoal.toString());
        }
      } else {
        // If not in cloud, push local goal to cloud
        await setDoc(goalDocRef, {
          dailyGoal: dailyGoal,
          updatedAt: new Date().toISOString()
        });
      }

      // 2. Fetch daily counts
      const dailyCountsCollectionRef = collection(db, `users/${userId}/daily_counts`);
      const querySnapshot = await getDocs(dailyCountsCollectionRef);
      
      setDailyCounts(prev => {
        const merged = { ...prev };
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const dateKey = docSnap.id;
          const cloudCounts = data.counts || {};
          
          if (!merged[dateKey]) {
            merged[dateKey] = cloudCounts;
          } else {
            const localToday = { ...merged[dateKey] };
            Object.keys(cloudCounts).forEach(zikrId => {
              localToday[zikrId] = Math.max(localToday[zikrId] || 0, cloudCounts[zikrId] || 0);
            });
            merged[dateKey] = localToday;
          }
        });
        
        // Push any local days that are missing in the cloud to the cloud
        Object.keys(prev).forEach(dateKey => {
          const cloudHasDay = querySnapshot.docs.some(d => d.id === dateKey);
          if (!cloudHasDay) {
            setDoc(doc(db, `users/${userId}/daily_counts`, dateKey), {
              counts: prev[dateKey],
              dateKey: dateKey,
              updatedAt: new Date().toISOString()
            }).catch(e => console.warn("Failed to backfill day to Firestore:", e));
          }
        });

        localStorage.setItem('nurul_zikr_counts_v1', JSON.stringify(merged));
        return merged;
      });

    } catch (err: any) {
      const isPermissionDenied = err?.code === 'permission-denied' || 
                                 err?.message?.includes('permission') || 
                                 String(err).toLowerCase().includes('permission');
      if (isPermissionDenied && attempt < 3) {
        console.warn(`[Sync] Permission denied on attempt ${attempt}. Waiting 1s before retry...`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return syncUserData(userId, attempt + 1);
      }
      console.error("Error syncing user stats from Firestore:", err);
    }
  };

  useEffect(() => {
    try {
      const today = getTodayDateKey();
      const todayCountsList = dailyCounts[today] || {};
      const todayTotalTaps = Object.values(todayCountsList).reduce((sum: number, val: any) => sum + (val || 0), 0);
      const dailyPercentage = Math.round((todayTotalTaps / dailyGoal) * 100) || 0;
      
      const progressIndicator = `[${dailyPercentage}%]`;
      document.title = `${progressIndicator} Barakah • Daily Tasbih`;
    } catch (e) {
      console.warn("Failed to update tab title with progress:", e);
    }
  }, [dailyCounts, dailyGoal]);

  const recordDevotionalLog = (zikrId: string, count: number = 1) => {
    try {
      const logsStr = localStorage.getItem('barakah_devotional_logs') || '[]';
      let logs = JSON.parse(logsStr);
      if (!Array.isArray(logs)) logs = [];
      logs.push({
        timestamp: new Date().toISOString(),
        zikrId,
        count
      });
      if (logs.length > 5000) logs.shift();
      localStorage.setItem('barakah_devotional_logs', JSON.stringify(logs));
    } catch (e) {
      console.error("Failed to log devotion event:", e);
    }
  };

  const incrementDailyCount = (zikrId: string) => {
    // Record the timestamp log event
    recordDevotionalLog(zikrId, 1);

    const today = getTodayDateKey();
    const previousDayCounts = dailyCounts[today] || {};
    const oldZikrCount = previousDayCounts[zikrId] || 0;
    const oldTodayTotal = Object.values(previousDayCounts).reduce((sum, val) => sum + (val || 0), 0);
    const newZikrCount = oldZikrCount + 1;
    const newTodayTotal = oldTodayTotal + 1;

    // Smart tactile haptic nudges for every 33rd, 99th, or 100th tap
    if (hapticEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        if (newZikrCount % 100 === 0) {
          navigator.vibrate([100, 60, 100, 60, 100]); // triple deep pulse
        } else if (newZikrCount % 99 === 0) {
          navigator.vibrate([80, 50, 80]); // double pulse
        } else if (newZikrCount % 33 === 0) {
          navigator.vibrate([50, 40, 50]); // subtle double pulse
        } else {
          navigator.vibrate(12); // standard subtle tap
        }
      } catch (e) {}
    }

    // Active Pathway Journey progress tracking
    if (activePathwaySession) {
      const { journeyId, dayNum, zikrId: pZikrId } = activePathwaySession;
      // Map the focus session zikr ID to our pathway's task ID if it matches
      // Standardize ID comparison (e.g., astaghfirullah vs lowercase/cleanup)
      const matchesId = zikrId.toLowerCase().includes(pZikrId.toLowerCase()) || pZikrId.toLowerCase().includes(zikrId.toLowerCase());
      if (matchesId) {
        incrementJourneyCount(journeyId, dayNum, pZikrId, 33);
      }
    }

    setDailyCounts(prev => {
      const updatedToday = { ...(prev[today] || {}) };
      updatedToday[zikrId] = (updatedToday[zikrId] || 0) + 1;
      const next = { ...prev, [today]: updatedToday };
      localStorage.setItem('nurul_zikr_counts_v1', JSON.stringify(next));

      if (auth.currentUser) {
        const userId = auth.currentUser.uid;
        setDoc(doc(db, `users/${userId}/daily_counts`, today), {
          counts: updatedToday,
          dateKey: today,
          updatedAt: new Date().toISOString()
        }).catch(err => {
          console.error("Failed to sync counts to Firestore:", err);
        });
      }

      return next;
    });

    const currentCard = zikrs.find(z => z.id === zikrId);
    const zikrTarget = currentCard && currentCard.targetCount && currentCard.targetCount > 0 ? currentCard.targetCount : 33;

    const dailyGoalKey = `barakah_daily_goal_shown_${today}_${dailyGoal}`;
    const zikrTargetKey = `barakah_zikr_target_shown_${today}_${zikrId}_${zikrTarget}`;

    if (newTodayTotal >= dailyGoal && localStorage.getItem(dailyGoalKey) !== 'true') {
      localStorage.setItem(dailyGoalKey, 'true');
      setConfettiEvent({
        id: Date.now(),
        type: 'goal',
        amount: dailyGoal
      });
      setShowGoalModal(true);
    } else if (newZikrCount >= zikrTarget && localStorage.getItem(zikrTargetKey) !== 'true') {
      localStorage.setItem(zikrTargetKey, 'true');
      setConfettiEvent({
        id: Date.now(),
        type: 'zikr',
        label: currentCard?.transliteration || currentCard?.text || 'this Tasbih item'
      });
    }
  };

  const decrementDailyCount = (zikrId: string) => {
    const today = getTodayDateKey();
    setDailyCounts(prev => {
      const updatedToday = { ...(prev[today] || {}) };
      updatedToday[zikrId] = Math.max(0, (updatedToday[zikrId] || 0) - 1);
      const next = { ...prev, [today]: updatedToday };
      localStorage.setItem('nurul_zikr_counts_v1', JSON.stringify(next));

      if (auth.currentUser) {
        const userId = auth.currentUser.uid;
        setDoc(doc(db, `users/${userId}/daily_counts`, today), {
          counts: updatedToday,
          dateKey: today,
          updatedAt: new Date().toISOString()
        }).catch(err => {
          console.error("Failed to sync counts to Firestore:", err);
        });
      }

      return next;
    });
  };

  const resetDailyCount = (zikrId: string) => {
    const today = getTodayDateKey();
    const currentCard = zikrs.find(z => z.id === zikrId);
    const zikrTarget = currentCard && currentCard.targetCount && currentCard.targetCount > 0 ? currentCard.targetCount : 33;
    localStorage.removeItem(`barakah_zikr_target_shown_${today}_${zikrId}_${zikrTarget}`);

    setDailyCounts(prev => {
      const updatedToday = { ...(prev[today] || {}) };
      updatedToday[zikrId] = 0;
      const next = { ...prev, [today]: updatedToday };
      localStorage.setItem('nurul_zikr_counts_v1', JSON.stringify(next));

      if (auth.currentUser) {
        const userId = auth.currentUser.uid;
        setDoc(doc(db, `users/${userId}/daily_counts`, today), {
          counts: updatedToday,
          dateKey: today,
          updatedAt: new Date().toISOString()
        }).catch(err => {
          console.error("Failed to sync counts to Firestore:", err);
        });
      }

      return next;
    });
  };

  const chartData = useMemo(() => {
    const data = [];
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      
      const year = d.getFullYear();
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;
      
      const countsForDay = dailyCounts[dateKey] || {};
      const totalCount = Object.values(countsForDay).reduce((sum, val) => sum + (val || 0), 0);
      
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const dayName = daysOfWeek[d.getDay()];
      
      data.push({
        dateKey,
        label,
        dayName,
        count: totalCount
      });
    }
    return data;
  }, [dailyCounts]);

  const devotionalLogs = useMemo(() => {
    return getDevotionalLogs(dailyCounts);
  }, [dailyCounts]);

  const devotionalInsights = useMemo(() => {
    return generateDevotionalInsights(devotionalLogs, zikrs);
  }, [devotionalLogs, zikrs]);

  const maxDailyTotal = useMemo(() => {
    return chartData.reduce((max, d) => Math.max(max, d.count), 0);
  }, [chartData]);

  const userCategory = useMemo(() => {
    if (maxDailyTotal >= 1000) {
      return { name: 'Tasbih Master', badge: '🏆 Tasbih Master', label: 'Grand Master of Tasbih', color: 'text-amber-400 border-amber-500/30 bg-amber-500/5' };
    }
    if (maxDailyTotal >= 500) {
      return { name: 'Devoted Servant', badge: '✨ Devoted Servant', label: 'Dedicated Remembrancer', color: 'text-teal-400 border-teal-500/30 bg-teal-500/5' };
    }
    if (maxDailyTotal >= 100) {
      return { name: 'Zikr Novice', badge: '🌱 Zikr Novice', label: 'Zikr Practitioner', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5' };
    }
    return { name: 'Seeker of Barakah', badge: 'Seeker of Barakah', label: 'Spiritual Seeker', color: 'text-white/40 border-white/10 bg-white/5' };
  }, [maxDailyTotal]);

  const streakStats = useMemo(() => {
    const getDateKey = (date: Date) => {
      return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
    };

    const getDayTotal = (dateKey: string) => {
      const counts = dailyCounts[dateKey] || {};
      return Object.values(counts).reduce((sum, val) => sum + (val || 0), 0);
    };

    let streak = 0;
    const todayStr = getDateKey(new Date());
    const todayTotal = getDayTotal(todayStr);
    const metToday = todayTotal >= dailyGoal;
    const activeToday = todayTotal > 0;

    let checkDate = new Date();
    if (!activeToday) {
      // If we haven't been active today, check if yesterday was active.
      // If not, our consecutive active streak is 0.
      checkDate.setDate(checkDate.getDate() - 1);
      const yesterdayStr = getDateKey(checkDate);
      if (getDayTotal(yesterdayStr) === 0) {
        return { count: 0, metToday, level: 'none', label: 'Ember Hearth', icon: '❄️', color: 'text-slate-400', badgeClass: 'bg-white/5 border-white/5 text-slate-400' };
      }
    }

    // Now count backwards consecutively
    while (true) {
      const dateKey = getDateKey(checkDate);
      if (getDayTotal(dateKey) > 0) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1); // Move to previous day
      } else {
        break;
      }
    }

    // Determine badge level/icons based on streak count
    let level = 'none';
    let label = 'Humble Beginnings';
    let icon = '🌱';
    let color = 'text-green-400';
    let badgeClass = 'bg-green-500/10 border-green-500/20 text-green-300';

    if (streak >= 15) {
      level = 'celestial';
      label = 'Celestial Beacon';
      icon = '🌌';
      color = 'text-indigo-400';
      badgeClass = 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300 shadow-[0_0_10px_rgba(99,102,241,0.2)] animate-pulse';
    } else if (streak >= 7) {
      level = 'devoted';
      label = 'Devoted Crescent';
      icon = '🌙';
      color = 'text-cyan-400';
      badgeClass = 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300';
    } else if (streak >= 3) {
      level = 'sacred';
      label = 'Sacred Fire';
      icon = '🔥';
      color = 'text-amber-400';
      badgeClass = 'bg-amber-500/15 border-amber-500/30 text-amber-300';
    } else if (streak >= 1) {
      level = 'steady';
      label = 'Kindling Ember';
      icon = '⚡';
      color = 'text-yellow-400';
      badgeClass = 'bg-yellow-500/10 border-yellow-500/20 text-yellow-300';
    }

    return { 
      count: streak, 
      metToday, 
      level, 
      label, 
      icon, 
      color, 
      badgeClass 
    };
  }, [dailyCounts, dailyGoal]);

  // Cache Statistics
  const [cacheStats, setCacheStats] = useState<{
    cachedCount: number;
    totalCount: number;
    cachedKeys: Set<string>;
  }>({ cachedCount: 0, totalCount: 0, cachedKeys: new Set() });

  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ 
    current: number; 
    total: number; 
    currentText: string; 
    isWaiting?: boolean;
    waitingTimer?: number;
    attempt?: number;
  } | null>(null);
  const syncCancelledRef = React.useRef(false);

  // States & helper for single-item caching
  const [syncingSingleIds, setSyncingSingleIds] = useState<Record<string, boolean>>({});

  const handleSyncSingle = async (zikr: Zikr) => {
    if (syncingSingleIds[zikr.id]) return;
    setSyncingSingleIds(prev => ({ ...prev, [zikr.id]: true }));
    try {
      const audioData = await generateTTS(zikr.text, voice, playbackSpeed);
      if (audioData) {
        const stats = await getLocalCacheStats(zikrs, voice, playbackSpeed);
        setCacheStats(stats);
      } else {
        setErrorMessage(`Failed to synthesize offline voice for "${zikr.text}".`);
      }
    } catch (e: any) {
      console.error(e);
      setErrorMessage(`Offline sync error: ${e?.message || e}`);
    } finally {
      setSyncingSingleIds(prev => ({ ...prev, [zikr.id]: false }));
    }
  };

  // States & helper for batch backdrop generator
  const [isGeneratingAllBackdrops, setIsGeneratingAllBackdrops] = useState(false);
  const [backdropProgress, setBackdropProgress] = useState<{ 
    current: number; 
    total: number; 
    text: string;
    isWaiting?: boolean;
    waitingTimer?: number;
    attempt?: number;
  } | null>(null);
  const backdropCancelledRef = React.useRef(false);

  const batchGenerateAllBackdrops = async () => {
    if (isGeneratingAllBackdrops) return;
    
    const zikrsToGenerate = zikrs.filter(z => !z.imageBackdrop);
    const total = zikrsToGenerate.length;
    
    if (total === 0) {
      setErrorMessage("✨ All Zikr cards already have their unique focus visual artwork!");
      return;
    }
    
    backdropCancelledRef.current = false;
    setIsGeneratingAllBackdrops(true);
    
    let successCount = 0;
    
    for (let i = 0; i < total; i++) {
      if (backdropCancelledRef.current) {
        setErrorMessage("Batch art generation paused by the user.");
        break;
      }
      
      const zikr = zikrsToGenerate[i];
      let success = false;
      let attempt = 1;
      let delayBeforeNext = 60; // Starting backoff duration in seconds
      
      while (!success && attempt <= 4) {
        if (backdropCancelledRef.current) break;
        
        setBackdropProgress({
          current: i + 1,
          total,
          text: zikr.text,
          isWaiting: false,
          attempt
        });
        
        try {
          const base64Img = await generateBackdropImage(zikr.text, zikr.translation);
          if (base64Img) {
            await updateZikrBackdrop(zikr.id, base64Img);
            successCount++;
            success = true;
          } else {
            if (attempt >= 2) break;
            attempt++;
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } catch (err: any) {
          const errMsg = String(err?.message || err || "").toLowerCase();
          const isRateLimit = errMsg.includes("quota") || 
                              errMsg.includes("rate") || 
                              errMsg.includes("429") || 
                              errMsg.includes("limit") || 
                              errMsg.includes("exhausted") ||
                              errMsg.includes("too many requests") ||
                              errMsg.includes("resource_exhausted") ||
                              err?.status === 429 ||
                              err?.code === 429 ||
                              err?.error?.code === 429;
          
          if (isRateLimit && attempt < 4) {
            console.warn(`[Batch Art] Rate Limit detected for "${zikr.text}". Auto-waiting ${delayBeforeNext} seconds...`);
            for (let s = delayBeforeNext; s > 0; s--) {
              if (backdropCancelledRef.current) break;
              setBackdropProgress({
                current: i + 1,
                total,
                text: zikr.text,
                isWaiting: true,
                waitingTimer: s,
                attempt
              });
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
            delayBeforeNext = Math.min(delayBeforeNext * 2, 120);
            attempt++;
          } else {
            console.error(`[Batch Art] Error painting backdrop for ${zikr.text}:`, err);
            if (attempt >= 2) {
              break;
            }
            attempt++;
            await new Promise(resolve => setTimeout(resolve, 1500));
          }
        }
      }
      
      if (!backdropCancelledRef.current) {
        // Safe natural delay between normal successful AI artwork requests
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }
    
    setIsGeneratingAllBackdrops(false);
    setBackdropProgress(null);
    
    if (backdropCancelledRef.current) {
      backdropCancelledRef.current = false;
    } else if (successCount > 0) {
      setErrorMessage(`🎉 Bulk painting complete! Successfully created ${successCount} focus artwork creations.`);
    }
  };

  const updateCacheStats = async () => {
    const stats = await getLocalCacheStats(zikrs, voice, playbackSpeed);
    setCacheStats(stats);
  };

  const syncAllAudioOffline = async () => {
    if (isSyncingAll) return;
    syncCancelledRef.current = false;
    setIsSyncingAll(true);
    setErrorMessage(null);

    // Fetch latest cache info
    const initialStats = await getLocalCacheStats(zikrs, voice, playbackSpeed);
    setCacheStats(initialStats);

    // Sync only non-offline items (skipping already cached ones)
    const uncachedList = zikrs.filter(z => !initialStats.cachedKeys.has(z.text));
    const total = uncachedList.length;

    if (total === 0) {
      setIsSyncingAll(false);
      alert(`✨ All ${zikrs.length} items are already fully synced offline for the current voice (${voice}) and speed (${playbackSpeed}x)!`);
      return;
    }

    let successCount = 0;
    let failedCount = 0;

    for (let i = 0; i < total; i++) {
      if (syncCancelledRef.current) {
        setErrorMessage("Offline sync paused by the user.");
        break;
      }

      const zikr = uncachedList[i];
      let attempt = 0;
      let success = false;
      let delayBeforeNext = 60; // wait 60 seconds originally on rate limit

      while (!success && attempt < 4) {
        if (syncCancelledRef.current) break;
        attempt++;

        setSyncProgress({ 
          current: i + 1, 
          total, 
          currentText: zikr.text,
          isWaiting: false,
          attempt
        });

        try {
          const audioData = await generateTTS(zikr.text, voice, playbackSpeed);
          if (audioData) {
            successCount++;
            success = true;
            // Reactively update counts in the UI as we populate
            const stats = await getLocalCacheStats(zikrs, voice, playbackSpeed);
            setCacheStats(stats);
          } else {
            if (attempt >= 2) {
              failedCount++;
              break; // give up on empty payload
            }
          }
        } catch (e: any) {
          const errMsg = String(e?.message || e || "").toLowerCase();
          const isRateLimit = errMsg.includes("quota") || 
                              errMsg.includes("rate") || 
                              errMsg.includes("429") || 
                              errMsg.includes("limit") || 
                              errMsg.includes("exhausted") ||
                              errMsg.includes("too many requests") ||
                              errMsg.includes("resource_exhausted") ||
                              e?.status === 429 ||
                              e?.code === 429 ||
                              e?.error?.code === 429;

          if (isRateLimit && attempt < 4) {
            console.warn(`[Offline Sync] Rate Limit detected for "${zikr.text}". Auto-waiting ${delayBeforeNext} seconds...`);
            // Dynamic countdown loop updating every second
            for (let s = delayBeforeNext; s > 0; s--) {
              if (syncCancelledRef.current) break;
              setSyncProgress({
                current: i + 1,
                total,
                currentText: zikr.text,
                isWaiting: true,
                waitingTimer: s,
                attempt
              });
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
            // Exponential backoff
            delayBeforeNext = Math.min(delayBeforeNext * 2, 120);
          } else {
            console.error(`[Offline Sync] Failed to synthesize: "${zikr.text}"`, e);
            if (attempt >= 2) {
              failedCount++;
              break;
            }
            // Short delay before retrying standard error
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }

      if (!syncCancelledRef.current) {
        // Safe small pause between normal successful calls to keep API happy
        await new Promise(resolve => setTimeout(resolve, 150));
      }
    }

    setIsSyncingAll(false);
    setSyncProgress(null);
    updateCacheStats();

    if (syncCancelledRef.current) {
      syncCancelledRef.current = false;
      setErrorMessage(`Sync offline paused. ${successCount} items cached successfully.`);
    } else {
      if (failedCount > 0) {
        setErrorMessage(`Offline sync complete: ${successCount} cached, ${failedCount} skipped due to errors.`);
      } else {
        alert(`🎉 SACRED OFFLINE SYNCHRONIZATION COMPLETE!\n\nAll ${successCount} missing audios have been synthesized and are stored safely in high-capacity storage on this device for 100% offline playtime.`);
      }
    }
  };

  const handleClearCache = async () => {
    if (confirm('Clear your local offline audio cache? This will delete all downloaded audio files from this device.')) {
      await clearAllLocalCache();
      updateCacheStats();
    }
  };

  const downloadCountHistoryReport = () => {
    try {
      const rows: string[][] = [
        ["Date", "Zikr ID", "Arabic / Bengali Text", "Transliteration", "Translation", "Taps Count"]
      ];

      const zikrMap = new Map<string, Zikr>();
      zikrs.forEach(z => zikrMap.set(z.id, z));

      const dates = Object.keys(dailyCounts).sort();

      dates.forEach(dateStr => {
        const counts = dailyCounts[dateStr] || {};
        Object.entries(counts).forEach(([zikrId, count]) => {
          if (count && count > 0) {
            const z = zikrMap.get(zikrId);
            const text = z ? z.text : 'Unknown or Deleted Card';
            const transliteration = z ? (z.transliteration || '') : '';
            const translation = z ? (z.translation || '') : '';
            rows.push([
              dateStr,
              zikrId,
              text,
              transliteration,
              translation,
              count.toString()
            ]);
          }
        });
      });

      if (rows.length <= 1) {
        alert("There is no tap history to export yet of your devotion.");
        return;
      }

      const escapeCsvCell = (val: string | number | undefined | null): string => {
        if (val === undefined || val === null) return '';
        const str = String(val);
        if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const csvContent = rows.map(r => r.map(escapeCsvCell).join(",")).join("\n");
      const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `nurul_zikr_tap_report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to generate CSV report of count history:", err);
      alert("An error occurred while generating the CSV report.");
    }
  };

  const exportDatabaseAndMedia = async () => {
    setIsExportingData(true);
    try {
      const allAudios = await getAllCachedAudios();
      
      const payload = {
        exportedAt: new Date().toISOString(),
        appName: "Nurul Zikr",
        description: "Devotional package export containing Zikr data, customized backdrop arts, play counts history, and local cached audio files.",
        databaseTables: {
          zikrs: zikrs.map(z => ({
            id: z.id,
            text: z.text,
            translation: z.translation || '',
            transliteration: z.transliteration || '',
            order: z.order || 0,
            tags: z.tags || [],
            imageBackdrop: z.imageBackdrop || null,
            userId: z.userId || null
          })),
          dailyCounts: dailyCounts,
          favorites: Array.from(favorites)
        },
        mediaCache: {
          audioCacheSize: allAudios.length,
          audios: allAudios.map(audio => ({
            key: audio.key,
            text: audio.text,
            voice: audio.voice,
            speed: audio.speed,
            audioBase64: audio.audioData,
            createdAt: audio.createdAt
          }))
        }
      };

      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `nurul_zikr_full_database_export_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      alert(`🎉 Export Complete!\n\nSuccessfully exported:\n• ${payload.databaseTables.zikrs.length} Zikr cards (including backdrop artwork)\n• ${allAudios.length} Cached voice recitation audios\n• Full daily tap logs history\n\nFile saved successfully!\n\nYou can use this JSON file to easily migrate to another database like PostgreSQL.`);
    } catch (err) {
      console.error("Export error:", err);
      alert("Could not export the requested database and audio resources.");
    } finally {
      setIsExportingData(false);
    }
  };

  // Clear error after 5s
  useEffect(() => {
    if (errorMessage) {
      const t = setTimeout(() => setErrorMessage(null), 5000);
      return () => clearTimeout(t);
    }
  }, [errorMessage]);

  // --- Sleep Timer Countdown Hook ---
  useEffect(() => {
    if (sleepTimeRemaining === null) return;
    if (sleepTimeRemaining <= 0) {
      stopCurrentAudio();
      setPlayingAll(false);
      setCurrentPlaying(null);
      setSleepTimer(null);
      setSleepTimeRemaining(null);
      setErrorMessage("Sleep timer finished: Playback stopped automatically.");
      return;
    }
    const interval = setInterval(() => {
      setSleepTimeRemaining(prev => {
        if (prev === null) return null;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepTimeRemaining, setPlayingAll, setCurrentPlaying]);

  // --- Night Mode & Automated Theme Switcher Side-Effects ---
  const isNightModeActive = nightModeEnabled && sleepTimeRemaining !== null && sleepTimeRemaining > 0;

  useEffect(() => {
    if (isNightModeActive) {
      document.documentElement.classList.add('night-mode-active');
      if (preNightModeVolume === null) {
        setPreNightModeVolume(volume);
        const lowerVolume = Math.min(volume, 0.15); // Automatically lower to <=15%
        setVolumeState(lowerVolume);
        setAudioVolume(lowerVolume);
      }
    } else {
      document.documentElement.classList.remove('night-mode-active');
      if (preNightModeVolume !== null) {
        setVolumeState(preNightModeVolume);
        setAudioVolume(preNightModeVolume);
        setPreNightModeVolume(null);
      }
    }
  }, [isNightModeActive, volume, preNightModeVolume]);

  useEffect(() => {
    if (!autoThemeSwitch) return;

    const checkAndApplyTheme = () => {
      const currentHour = new Date().getHours();
      let targetTheme: 'midnight' | 'ivory';
      
      if (morningHour < nightHour) {
        if (currentHour >= morningHour && currentHour < nightHour) {
          targetTheme = 'ivory';
        } else {
          targetTheme = 'midnight';
        }
      } else {
        if (currentHour >= morningHour || currentHour < nightHour) {
          targetTheme = 'ivory';
        } else {
          targetTheme = 'midnight';
        }
      }

      if (activeTheme !== targetTheme) {
        setActiveTheme(targetTheme);
      }
    };

    checkAndApplyTheme();
    const interval = setInterval(checkAndApplyTheme, 20000); // Check every 20s
    return () => clearInterval(interval);
  }, [autoThemeSwitch, morningHour, nightHour, activeTheme]);

  useEffect(() => {
    let unsubJournal: (() => void) | null = null;
    let unsubZikrs: (() => void) | null = null;

    // Check if Guest Mode is active from a previous session
    let isGuest = false;
    try {
      isGuest = typeof window !== 'undefined' && localStorage.getItem('barakah_guest_mode') === 'true';
    } catch (e) {
      console.warn('LocalStorage not available:', e);
    }

    if (isGuest) {
      const guestUser = {
        uid: 'default_user',
        email: 'guest@barakah.com',
        displayName: 'Guest User',
        isGuest: true
      };
      setUser(guestUser);
      // Wait for store initialization to apply guest preferences
      setTimeout(() => {
        useZikrStore.getState().setOfflineMode(true);
        useJournalStore.getState().switchToLocalFallback();
        useJourneyStore.getState().initProgress('default_user');
      }, 0);
    }

    const unsub = onAuthStateChanged(auth, (u) => {
      let currentlyGuest = false;
      try {
        currentlyGuest = typeof window !== 'undefined' && localStorage.getItem('barakah_guest_mode') === 'true';
      } catch (e) {}

      if (currentlyGuest) {
        const guestUser = {
          uid: 'default_user',
          email: 'guest@barakah.com',
          displayName: 'Guest User',
          isGuest: true
        };
        setUser(guestUser);
        useZikrStore.getState().setOfflineMode(true);
        useJournalStore.getState().switchToLocalFallback();
        useJourneyStore.getState().initProgress('default_user');
        return;
      }

      setUser(u);
      if (u) {
        unsubZikrs = fetchZikrs();
        seedInitialData();
        unsubJournal = fetchEntries();
        syncUserData(u.uid);
        initProgress(u.uid);
      } else {
        initProgress();
        if (unsubJournal) {
          unsubJournal();
          unsubJournal = null;
        }
        if (unsubZikrs) {
          unsubZikrs();
          unsubZikrs = null;
        }
      }
    });
    return () => {
      unsub();
      if (unsubJournal) unsubJournal();
      if (unsubZikrs) unsubZikrs();
    };
  }, [initProgress, fetchZikrs, seedInitialData, fetchEntries]);

  useEffect(() => {
    if (zikrs && zikrs.length > 0) {
      updateCacheStats();
    }
  }, [zikrs, voice, playbackSpeed]);

  const playSingle = async (zikr: Zikr, playOnce = false) => {
    // Synchronize active sequence index state so next/prev skips function correctly
    const idxInFiltered = filteredZikrs.findIndex(z => z.id === zikr.id);
    if (idxInFiltered !== -1) {
      setQueue(filteredZikrs);
      setCurrentIndex(idxInFiltered);
    } else {
      const idxInAll = zikrs.findIndex(z => z.id === zikr.id);
      if (idxInAll !== -1) {
        setQueue(zikrs);
        setCurrentIndex(idxInAll);
      }
    }

    if (currentPlayingId === zikr.id && !isPaused) return;
    
    if (currentPlayingId === zikr.id && isPaused) {
      setIsPaused(false);
      resumeAudio();
      return;
    }

    setIsPaused(false);
    setCurrentPlaying(zikr.id);
    incrementPlayCount(zikr.id);
    setHistory(prev => [zikr, ...prev.filter(h => h.id !== zikr.id)].slice(0, 5));
    if (!playOnce) {
      setTheatreSessionCount(0);
    }
    
    try {
      const loops = playOnce ? 1 : (zikr.isInfiniteLoop ? Infinity : (zikr.targetCount && zikr.targetCount > 0 ? zikr.targetCount : 1));
      const audioData = await generateTTS(zikr.text, voice, playbackSpeed);
      if (audioData) {
        updateCacheStats();
        for (let i = 0; i < loops; i++) {
          if (useZikrStore.getState().currentPlayingId !== zikr.id) break;
          await playAudio(audioData, playbackSpeed);
          incrementDailyCount(zikr.id);
          setTheatreSessionCount(prev => prev + 1);
          if (i < loops - 1) {
            await new Promise(r => setTimeout(r, 600));
          }
        }
      }
    } catch (e: any) {
      console.warn("Gemini TTS fallback triggered:", e);
      const errMsg = String(e?.message || e || "");
      if (errMsg.includes("decode") || errMsg.includes("Unable to decode")) {
        console.warn(`Decoding failed for "${zikr.text}". Evicting corrupt cache...`);
        evictAudioCache(zikr.text, voice, playbackSpeed).catch(err => 
          console.warn("Error evicting corrupt cache:", err)
        );
      }
      // Only show error if it's specifically a quota issue
      if (errMsg.includes('429')) {
        setErrorMessage("Gemini quota reached. Switching to local voice...");
      }
      
      const loops = playOnce ? 1 : (zikr.isInfiniteLoop ? Infinity : (zikr.targetCount && zikr.targetCount > 0 ? zikr.targetCount : 1));
      for (let i = 0; i < loops; i++) {
        if (useZikrStore.getState().currentPlayingId !== zikr.id) break;
        await speakWithBrowser(zikr.text, playbackSpeed).catch(() => {
          setErrorMessage("Playback failed across all models.");
        });
        incrementDailyCount(zikr.id);
        setTheatreSessionCount(prev => prev + 1);
        if (i < loops - 1) {
          await new Promise(r => setTimeout(r, 600));
        }
      }
    } finally {
      if (!isPlayingAll) {
        setCurrentPlaying(null);
        if (autoExitZenMode) {
          setIsZenMode(false);
        }
      }
    }
  };

  const playSequential = async () => {
    if (isPlayingAll) {
      setPlayingAll(false);
      setIsPaused(false);
      cancelBrowserSpeech();
      stopCurrentAudio();
      return;
    }
    
    stopCurrentAudio();
    setPlayingAll(true);
    setIsPaused(false);
    
    // Default queue to current filtered list if empty
    if (queue.length === 0) {
      setQueue(filteredZikrs);
    }

    const { queue: currentQueue, currentIndex: currentIdx } = useZikrStore.getState();
    let startIdx = currentIdx === -1 ? 0 : currentIdx;

    let i = startIdx;
    
    const getZikrAudio = async (idx: number) => {
      if (idx < 0 || idx >= currentQueue.length) return null;
      const zikr = currentQueue[idx];
      try {
        return await generateTTS(zikr.text, voice, playbackSpeed);
      } catch (e) {
        console.warn(`Pre-fetch TTS failed for index ${idx}:`, e);
        return null;
      }
    };

    // Pre-fetch first audio
    let currentAudioInput: string | { audio: HTMLAudioElement; url: string } | null = await getZikrAudio(i);

    while (i < currentQueue.length) {
      if (!useZikrStore.getState().isPlayingAll) break;
      setCurrentIndex(i);
      const zikr = currentQueue[i];
      setCurrentPlaying(zikr.id);
      incrementPlayCount(zikr.id);
      
      setHistory(prev => [zikr, ...prev.filter(h => h.id !== zikr.id)].slice(0, 5));

      const nextIdx = i + 1;
      const nextAudioPromise = getZikrAudio(nextIdx);

      try {
        if (currentAudioInput) {
          updateCacheStats();
          const nextAudioData = await nextAudioPromise;

          // Play current Zikr with custom crossfade duration
          const plays = await playAudioWithCrossfade(currentAudioInput, nextAudioData, playbackSpeed, crossfadeDuration);
          incrementDailyCount(zikr.id);

          // Wait until appropriate promise depending on crossfade duration
          if (crossfadeDuration > 0) {
            await plays.transitionPromise;
          } else {
            await plays.endedPromise;
          }

          // Optional subtle chime between items in the queue
          if (chimeBetweenItems && useZikrStore.getState().isPlayingAll && nextIdx < currentQueue.length) {
            await playSoftChime();
          }

          // Introduce a natural brief pause / break before the next item starts
          if (useZikrStore.getState().isPlayingAll && nextIdx < currentQueue.length) {
            const delay = crossfadeDuration > 0 ? 0 : (600 / playbackSpeed);
            if (delay > 0) {
              await new Promise(r => setTimeout(r, delay));
            }
          }
          currentAudioInput = plays.nextAudioRef;
        } else {
          await speakWithBrowser(zikr.text, playbackSpeed).catch(() => {
            setErrorMessage("Playback failed across models.");
          });
          incrementDailyCount(zikr.id);
          await new Promise(r => setTimeout(r, 1000 / playbackSpeed));
          currentAudioInput = await nextAudioPromise;
        }
      } catch (e: any) {
        console.warn("Sequential playback loop error:", e);
        await speakWithBrowser(zikr.text, playbackSpeed).catch(() => {});
        incrementDailyCount(zikr.id);
        await new Promise(r => setTimeout(r, 1000 / playbackSpeed));
        currentAudioInput = await nextAudioPromise;
      }

      i++;
    }
    
    setPlayingAll(false);
    setCurrentPlaying(null);
    if (autoExitZenMode) {
      setIsZenMode(false);
    }
  };

  const handleSkipNext = () => {
    const next = nextZikr();
    if (next) playSingle(next);
  };

  const handleSkipPrev = () => {
    const prev = prevZikr();
    if (prev) playSingle(prev);
  };

  const handleDownload = async (zikr: Zikr) => {
    const audioData = await generateTTS(zikr.text, voice, playbackSpeed);
    if (audioData) {
      downloadAudio(audioData, `${zikr.text.slice(0, 15)}.wav`);
    } else {
      setErrorMessage("Could not generate audio for download.");
    }
  };

  const allCategories = useMemo(() => {
    const list = new Set<string>();
    zikrs.forEach(z => {
      const tags = z.tags && z.tags.length > 0 ? z.tags : getDefaultTagsForText(z.text, z.translation);
      tags.forEach(t => {
        if (t && t.trim() !== "") {
          list.add(t.trim());
        }
      });
    });
    return Array.from(list).sort();
  }, [zikrs]);

  const categoryOptions = useMemo(() => {
    return [
      { value: 'all', label: 'All Categories' },
      ...allCategories.map(cat => ({ value: cat, label: cat }))
    ];
  }, [allCategories]);

  const sortOptions = useMemo(() => {
    return [
      { value: 'added', label: 'Added Date' },
      { value: 'alpha', label: 'Alphabetical' },
      { value: 'most_played', label: 'Most Played' }
    ];
  }, []);

  const filteredZikrs = useMemo(() => {
    let list = zikrs;

    if (selectedCategory !== 'all') {
      list = list.filter(z => {
        const tags = z.tags && z.tags.length > 0 ? z.tags : getDefaultTagsForText(z.text, z.translation);
        return tags.includes(selectedCategory);
      });
    }

    list = list.filter(z => 
      z.text.toLowerCase().includes(searchQuery.toLowerCase()) || 
      z.translation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (z.transliteration && z.transliteration.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    // Apply cosmic sorting if enabled and selectedCategory === 'all'
    if (prioritizeCosmicWindow && selectedCategory === 'all' && searchQuery === '') {
      const windowData = getCosmicWindow(currentHour);
      list = [...list].sort((a, b) => {
        const tagsA = a.tags && a.tags.length > 0 ? a.tags : getDefaultTagsForText(a.text, a.translation);
        const tagsB = b.tags && b.tags.length > 0 ? b.tags : getDefaultTagsForText(b.text, b.translation);
        
        const matchA = tagsA.some(t => windowData.tags.includes(t));
        const matchB = tagsB.some(t => windowData.tags.includes(t));

        // For night window, also bubble up forgiveness terms
        const isNight = windowData.id === 'night';
        const isForgiveA = isNight && (
          a.text.includes("أستغفر") || 
          a.text.includes("استغفر") || 
          a.translation.toLowerCase().includes("forgive") || 
          a.translation.toLowerCase().includes("pardon")
        );
        const isForgiveB = isNight && (
          b.text.includes("أستغفر") || 
          b.text.includes("استغفر") || 
          b.translation.toLowerCase().includes("forgive") || 
          b.translation.toLowerCase().includes("pardon")
        );

        const priorityA = matchA || isForgiveA ? 1 : 0;
        const priorityB = matchB || isForgiveB ? 1 : 0;

        if (priorityA !== priorityB) {
          return priorityB - priorityA; // priority 1 comes first
        }

        // Fallback to chosen sort options
        if (sortBy === 'alpha') {
          const diff = a.text.localeCompare(b.text, ['ar', 'bn', 'en']);
          return sortOrder === 'asc' ? diff : -diff;
        } else if (sortBy === 'most_played') {
          const countA = playCounts[a.id] || 0;
          const countB = playCounts[b.id] || 0;
          return sortOrder === 'asc' ? countA - countB : countB - countA;
        } else {
          const diff = (a.order ?? 0) - (b.order ?? 0);
          return sortOrder === 'asc' ? diff : -diff;
        }
      });
    } else {
      if (sortBy === 'alpha') {
        list = [...list].sort((a, b) => {
          const diff = a.text.localeCompare(b.text, ['ar', 'bn', 'en']);
          return sortOrder === 'asc' ? diff : -diff;
        });
      } else if (sortBy === 'most_played') {
        list = [...list].sort((a, b) => {
          const countA = playCounts[a.id] || 0;
          const countB = playCounts[b.id] || 0;
          return sortOrder === 'asc' ? countA - countB : countB - countA;
        });
      } else {
        list = [...list].sort((a, b) => {
          const diff = (a.order ?? 0) - (b.order ?? 0);
          return sortOrder === 'asc' ? diff : -diff;
        });
      }
    }

    // Guard against duplicate IDs to completely eliminate the React key warning
    const seen = new Set<string>();
    return list.filter(z => {
      if (seen.has(z.id)) return false;
      seen.add(z.id);
      return true;
    });
  }, [zikrs, searchQuery, selectedCategory, sortBy, sortOrder, playCounts, prioritizeCosmicWindow, currentHour]);

  const favoritesList = useMemo(() => {
    return zikrs.filter(z => favorites.has(z.id));
  }, [zikrs, favorites]);

  const currentZikr = useMemo(() => {
    const activeId = currentPlayingId || selectedTheatreZikrId;
    return zikrs.find(z => z.id === activeId);
  }, [zikrs, currentPlayingId, selectedTheatreZikrId]);

  useEffect(() => {
    setTheatreSessionCount(0);
  }, [currentZikr?.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Quick-Pause shortcut ('P' key / 'p')
      // If we are in an input/textarea, require a modifier like Alt or Ctrl to avoid blocking typing.
      const isPKey = e.key === 'p' || e.key === 'P' || e.code === 'KeyP';
      if (isPKey) {
        const activeEl = document.activeElement;
        let isInInput = false;
        if (activeEl) {
          const tagName = activeEl.tagName.toLowerCase();
          const contentEditable = activeEl.getAttribute('contenteditable');
          if (
            tagName === 'input' || 
            tagName === 'textarea' || 
            contentEditable === 'true' || 
            contentEditable === ''
          ) {
            isInInput = true;
          }
        }

        const hasModifier = e.altKey || e.ctrlKey || e.metaKey;
        if (!isInInput || hasModifier) {
          e.preventDefault();
          const newPaused = !isPaused;
          setIsPaused(newPaused);
          if (newPaused) pauseAudio();
          else resumeAudio();
          return;
        }
      }

      const activeEl = document.activeElement;
      if (activeEl) {
        const tagName = activeEl.tagName.toLowerCase();
        const contentEditable = activeEl.getAttribute('contenteditable');
        if (
          tagName === 'input' || 
          tagName === 'textarea' || 
          contentEditable === 'true' || 
          contentEditable === ''
        ) {
          return;
        }
      }

      switch (e.code) {
        case 'Escape': {
          e.preventDefault();
          setGalleryZikr(null);
          setShowSettings(false);
          setShowKeyboardShortcuts(false);
          break;
        }
        case 'Space': {
          e.preventDefault();
          if (isPlayingAll || currentZikr) {
            const newPaused = !isPaused;
            setIsPaused(newPaused);
            if (newPaused) pauseAudio();
            else resumeAudio();
          } else if (queue.length > 0) {
            playSequential();
          } else if (zikrs.length > 0) {
            playSingle(zikrs[0]);
          }
          break;
        }
        case 'ArrowRight':
        case 'ArrowDown': {
          e.preventDefault();
          handleSkipNext();
          break;
        }
        case 'ArrowLeft':
        case 'ArrowUp': {
          e.preventDefault();
          handleSkipPrev();
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentZikr, isPaused, isPlayingAll, queue, zikrs, playSingle, playSequential, handleSkipNext, handleSkipPrev, galleryZikr, setGalleryZikr, showSettings, setShowSettings, showKeyboardShortcuts, setShowKeyboardShortcuts]);

  if (!user) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center relative overflow-hidden bg-gradient-to-br from-[#0a0f26] via-[#050714] to-[#0c0d29] px-4">
        <div className="atmosphere">
          <div className="mesh-teal" />
          <div className="mesh-indigo" />
          <div className="mesh-blue" />
          <div className="mesh-amber" />
        </div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="z-10 w-full max-w-md p-8 md:p-10 rounded-[2.5rem] border border-white/10 bg-white/[0.024] backdrop-blur-3xl shadow-[0_24px_85px_rgba(0,0,0,0.5)] flex flex-col items-center hover:bg-white/[0.04] transition-colors duration-500"
        >
          <div className="w-20 h-20 bg-emerald-950/25 rounded-[2rem] border border-emerald-500/15 flex items-center justify-center shadow-xl shadow-emerald-950/40 mb-6">
            <BarakahIcon size={64} className="animate-pulse" />
          </div>
          
          <div className="text-center space-y-2 mb-8">
            <h1 className="text-4xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60 font-serif">
              Barakah
            </h1>
            <p className="text-white/40 text-xs font-light tracking-wide max-w-xs mx-auto text-center">
              A serene companion for your spiritual journey, powered by gentle AI guidance.
            </p>
          </div>

          {/* Authentication Mode Tabs */}
          <div className="w-full grid grid-cols-2 bg-white/5 p-1 rounded-2xl border border-white/5 mb-6">
            <button
              type="button"
              onClick={() => { setAuthMode('signin'); setAuthError(null); }}
              className={cn(
                "py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer",
                authMode === 'signin' 
                  ? "bg-brand text-slate-900 font-extrabold shadow-lg" 
                  : "text-white/45 hover:text-white"
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('signup'); setAuthError(null); }}
              className={cn(
                "py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer",
                authMode === 'signup' 
                  ? "bg-brand text-slate-900 font-extrabold shadow-lg" 
                  : "text-white/45 hover:text-white"
              )}
            >
              Sign Up
            </button>
          </div>

          {/* Credentials Form */}
          <form onSubmit={handleEmailAuthSubmit} className="w-full space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold block ml-1 text-left">Email or Username</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder={authMode === 'signin' ? "e.g. sany or email" : "Choose username or enter email"}
                  value={emailOrUsername}
                  onChange={(e) => setEmailOrUsername(e.target.value)}
                  disabled={authLoading}
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/5 hover:border-white/10 focus:border-brand/35 rounded-2xl text-xs font-sans text-white focus:outline-none transition-all"
                />
                <User size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
              </div>
              <p className="text-[8px] text-white/20 ml-1 text-left">
                If typing a username like <span className="font-mono text-brand/60">sany</span>, we automatically resolve formatting.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold block ml-1 text-left">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={authLoading}
                  className="w-full pl-10 pr-10 py-3 bg-white/5 border border-white/5 hover:border-white/10 focus:border-brand/35 rounded-2xl text-xs font-sans text-white focus:outline-none transition-all"
                />
                <Lock size={13} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 p-1"
                >
                  {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </div>

            {authError && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-[10px] text-left leading-normal font-sans">
                ⚠️ {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 bg-brand text-slate-900 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all hover:scale-[1.02] active:scale-95 shadow-[0_4px_20px_rgba(45,212,191,0.2)] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              {authLoading ? (
                <>
                  <RefreshCw size={12} className="animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <LogIn size={12} />
                  <span>{authMode === 'signin' ? 'Sign In' : 'Create Account'}</span>
                </>
              )}
            </button>
          </form>

          {/* Separator / Alternative options */}
          <div className="w-full flex items-center gap-3 my-5">
            <div className="h-[1px] flex-1 bg-white/5" />
            <span className="text-[9px] uppercase tracking-widest text-white/20 font-bold font-sans">Or continue with</span>
            <div className="h-[1px] flex-1 bg-white/5" />
          </div>

          <button 
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-3 bg-white/5 border border-white/5 hover:border-white/10 text-white rounded-2xl font-bold text-xs transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <LogIn size={13} className="text-white/50" />
            <span>Google Account</span>
          </button>

          <button 
            type="button"
            onClick={handleContinueAsGuest}
            className="w-full py-3 bg-teal-500/10 border border-teal-500/20 text-teal-300 hover:bg-teal-500/20 rounded-2xl font-bold text-xs transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 cursor-pointer shadow-md mt-3"
          >
            <Sparkles size={13} className="text-teal-400" />
            <span>Continue as Guest</span>
          </button>
          
          <p className="text-[9px] text-white/20 mt-6 leading-relaxed font-sans text-center font-light">
            {authMode === 'signin' 
              ? "Don't have an account? Select 'Sign Up' tab above to register." 
              : "Already have a key? Select 'Sign In' tab above."}
          </p>

          <div className="w-full mt-6 p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2 text-left">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-teal-400 font-extrabold">
              <Info size={11} className="text-teal-400 shrink-0" />
              <span>Environment Configuration</span>
            </div>
            <p className="text-[10px] leading-relaxed text-white/50 font-light">
              Running locally without Firebase? Click <strong className="text-teal-300 font-bold">Continue as Guest</strong> to use fully functional local mode. All data (zikrs, journaling, favorites, progress) will automatically store in <code className="bg-white/5 px-1 py-0.5 rounded font-mono text-[9px] text-teal-200">localStorage</code>.
            </p>
            <p className="text-[10px] leading-relaxed text-white/50 font-light">
              To sync with your own cloud database, update <code className="bg-white/5 px-1 py-0.5 rounded font-mono text-[9px] text-teal-200">firebase-applet-config.json</code> at the project root with your Firebase credentials.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion={isNightModeActive ? "always" : "user"}>
      <div className="h-screen w-screen bg-transparent text-white font-sans relative flex flex-col overflow-hidden">
        {isNightModeActive && (
          <div className="fixed inset-0 bg-amber-600/[0.08] pointer-events-none z-[9999] mix-blend-multiply transition-opacity duration-1000" />
        )}
        {/* Toast Error */}
      <AnimatePresence>
        {errorMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 bg-red-500/90 backdrop-blur-md rounded-full shadow-2xl flex items-center gap-3 border border-red-400/20"
          >
            <X size={14} className="cursor-pointer" onClick={() => setErrorMessage(null)} />
            <span className="text-xs font-bold tracking-wide">{errorMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="atmosphere">
        {currentZikr?.imageBackdrop && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.35 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
            className="absolute inset-0 pointer-events-none z-0"
          >
            <img 
              src={currentZikr.imageBackdrop} 
              alt="Deep ambient focus backplate artwork"
              className="w-full h-full object-cover filter brightness-[0.7] contrast-[1.05]"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-[#020516]/80" />
          </motion.div>
        )}
        <div className="mesh-teal" />
        <div className="mesh-indigo" />
        <div className="mesh-blue" />
        <div className="mesh-amber" />
      </div>

      {/* Header */}
      <header className="h-20 flex items-center justify-between px-8 z-20 border-b border-white/10 backdrop-blur-3xl bg-slate-950/20">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-emerald-950/30 rounded-xl border border-emerald-500/10 flex items-center justify-center shadow-lg">
            <BarakahIcon size={34} />
          </div>
          <div className="flex flex-col text-left">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-serif leading-none">
              Barakah
            </h1>
            {user && (
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-[9px] font-mono tracking-widest text-[#2dd4bf] font-black uppercase">
                  {userCategory.badge}
                </span>
                {isLocalMode && (
                  <span className="text-[8px] font-mono tracking-wider text-amber-400/90 border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 rounded uppercase font-bold" title="Operating with 100% resilient offline local storage because Firestore quota is exceeded. Any changes are saved safely on your device!">
                    Offline Mode
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          {isZenMode ? (
            <>
              <div className="flex items-center gap-2 px-3 py-1 bg-[#2dd4bf]/10 border border-[#2dd4bf]/25 rounded-full select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2dd4bf] animate-ping" />
                <span className="text-[9px] font-mono tracking-widest text-[#2dd4bf] font-black uppercase">Zen Mode Active</span>
              </div>
              <button 
                onClick={() => {
                  setShowQueue(false);
                  setShowSettings(!showSettings);
                }}
                className={cn(
                  "p-2.5 rounded-full transition-all border border-white/5",
                  showSettings ? "bg-brand text-slate-900 border-brand" : "bg-white/5 text-white/40 hover:bg-white/10"
                )}
                title="Settings"
              >
                <Settings size={18} />
              </button>
            </>
          ) : (
            <>
              {/* Desktop Filters & Controls (xl:flex, hidden otherwise to prevent crowding) */}
              <div className="hidden xl:flex items-center gap-6">
                <div className="relative w-44 focus-within:w-56 transition-all duration-300">
                  <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50" />
                  <input 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search sacred words..."
                    className="w-full bg-slate-900/60 border border-white/20 rounded-full py-2 pl-10 pr-4 text-xs focus:bg-slate-900 focus:border-brand/50 outline-none transition-all placeholder:text-white/50 text-white font-semibold shadow-inner"
                  />
                </div>

                {/* Category Filter Dropdown */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] uppercase font-black tracking-widest text-brand hidden md:inline">Category:</span>
                  <CustomDropdown
                    value={selectedCategory}
                    onChange={setSelectedCategory}
                    options={categoryOptions}
                    align="left"
                    listWidthClass="w-56"
                  />
                </div>

                {/* Sorting Dropdown */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] uppercase font-black tracking-widest text-brand hidden md:inline">Sort:</span>
                  <CustomDropdown
                    value={sortBy}
                    onChange={(val) => setSortBy(val as any)}
                    options={sortOptions}
                    align="left"
                    listWidthClass="w-48"
                  />
                  <button
                    onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                    title={sortOrder === 'asc' ? "Sort Ascending (Click to sort Descending)" : "Sort Descending (Click to sort Ascending)"}
                    className="bg-white/5 border border-white/10 p-2 rounded-full hover:bg-white/10 hover:text-brand text-white/65 active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 w-8.5 h-8.5"
                  >
                    {sortOrder === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                  </button>
                </div>
                
                <div className="flex gap-3">
                  <button 
                    onClick={handleShuffleFocus}
                    disabled={!zikrs || zikrs.length === 0}
                    title="Shuffle Session Focus"
                    className="p-2.5 rounded-full transition-all border border-white/5 bg-white/5 text-white/60 hover:bg-white/10 hover:text-brand flex items-center justify-center hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                  >
                    <Shuffle size={18} />
                  </button>
                  <button 
                    onClick={() => {
                      setShowSettings(false);
                      setShowQueue(!showQueue);
                    }}
                    className={cn(
                      "p-2.5 rounded-full transition-all border border-white/5 relative",
                      showQueue ? "bg-brand text-slate-900 border-brand" : "bg-white/5 text-white/40 hover:bg-white/10"
                    )}
                  >
                    <ListMusic size={18} />
                    {queue.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand text-slate-900 text-[8px] flex items-center justify-center font-black animate-pulse">{queue.length}</span>}
                  </button>
                  <button 
                    onClick={() => setShowAiCompanion(true)}
                    className="px-4 py-2 bg-gradient-to-r from-teal-500/10 to-brand/10 hover:from-teal-500/20 hover:to-brand/20 border border-[#2dd4bf]/20 text-[#2dd4bf] rounded-full text-[10px] uppercase tracking-widest font-bold transition-all flex items-center gap-1.5 shadow-[0_0_15px_rgba(45,212,191,0.1)] hover:shadow-[0_0_20px_rgba(45,212,191,0.2)] hover:scale-105 cursor-pointer shrink-0"
                  >
                    <Sparkles size={11} className="animate-pulse" />
                    AI Dua Generator
                  </button>
                  <button 
                    onClick={() => {
                      setShowQueue(false);
                      setShowSettings(false);
                      setShowJournal(!showJournal);
                    }}
                    className={cn(
                      "px-4 py-2 border rounded-full text-[10px] uppercase tracking-widest font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow-md",
                      showJournal
                        ? "bg-amber-400 text-slate-900 border-amber-400 font-extrabold hover:bg-amber-300 shadow-amber-400/20"
                        : "bg-amber-500/10 border-amber-500/20 text-amber-300 hover:bg-amber-500/20 hover:text-amber-200"
                    )}
                  >
                    <BookOpen size={11} className={showJournal ? "animate-pulse font-bold" : ""} />
                    Spiritual Journal
                  </button>
                  {isAdmin && (
                    <button 
                      onClick={() => setModalMode({ mode: 'add' })}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 rounded-full text-[10px] uppercase tracking-widest font-bold transition-all shrink-0 cursor-pointer"
                    >
                      + Add New
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      setShowQueue(false);
                      setShowSettings(!showSettings);
                    }}
                    className={cn(
                      "p-2.5 rounded-full transition-all border border-white/5",
                      showSettings ? "bg-brand text-slate-900 border-brand" : "bg-white/5 text-white/40 hover:bg-white/10"
                    )}
                  >
                    <Settings size={18} />
                  </button>
                  <button 
                    onClick={playSequential}
                    className={cn(
                      "px-6 py-2 rounded-full text-[10px] uppercase tracking-widest font-black transition-all shadow-lg",
                      isPlayingAll 
                        ? "bg-red-500 text-white shadow-red-500/20" 
                        : "bg-brand text-slate-900 shadow-brand/30 hover:scale-105 active:scale-95"
                    )}
                  >
                    {isPlayingAll ? 'Stop Playback' : 'Start Queue' }
                  </button>
                </div>

                <button onClick={handleSignOut} className="text-white/20 hover:text-red-400 transition-colors shrink-0 ml-4">
                  <LogOut size={18} />
                </button>
              </div>

              {/* Mobile Filters & Controls Trigger Bar (xl:hidden, visible on small/medium screens) */}
              <div className="flex xl:hidden items-center gap-2.5">
                <button 
                  onClick={() => {
                    setShowSettings(false);
                    setMobileMenuOpen(false);
                    setShowQueue(!showQueue);
                  }}
                  className={cn(
                    "p-2 rounded-full transition-all border border-white/5 relative flex items-center justify-center w-9 h-9 active:scale-95",
                    showQueue ? "bg-brand text-slate-900 border-brand" : "bg-white/5 text-white/40 hover:bg-white/10"
                  )}
                  title="Queue"
                >
                  <ListMusic size={16} />
                  {queue.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand text-slate-900 text-[8px] flex items-center justify-center font-black animate-pulse">
                      {queue.length}
                    </span>
                  )}
                </button>

                <button 
                  onClick={() => {
                    setShowQueue(false);
                    setMobileMenuOpen(false);
                    setShowSettings(!showSettings);
                  }}
                  className={cn(
                    "p-2 rounded-full transition-all border border-white/5 flex items-center justify-center w-9 h-9 active:scale-95",
                    showSettings ? "bg-brand text-slate-900 border-brand" : "bg-white/5 text-white/40 hover:bg-white/10"
                  )}
                  title="Settings"
                >
                  <Settings size={16} />
                </button>

                <button 
                  onClick={() => {
                    setShowQueue(false);
                    setShowSettings(false);
                    setMobileMenuOpen(!mobileMenuOpen);
                  }}
                  className={cn(
                    "p-2 rounded-full transition-all border border-white/5 flex items-center justify-center w-9 h-9 active:scale-95",
                    mobileMenuOpen ? "bg-[#2dd4bf] text-slate-900 border-[#2dd4bf]" : "bg-white/5 text-white/40 hover:bg-white/10"
                  )}
                  title="Actions Panel"
                >
                  {mobileMenuOpen ? <X size={16} /> : <Sliders size={16} />}
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Mobile Collapsible Actions Drawer Panel */}
      <AnimatePresence>
        {mobileMenuOpen && !isZenMode && (
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.15 }}
            className="absolute top-20 left-0 right-0 z-40 bg-slate-950/98 backdrop-blur-3xl border-b border-white/10 p-6 space-y-6 shadow-2xl xl:hidden max-h-[calc(100vh-5rem)] overflow-y-auto settings-scrollbar text-left"
          >
            {/* Search */}
            <div className="space-y-1.5 text-left">
              <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black">Search sacred words</label>
              <div className="relative">
                <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50" />
                <input 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sacred words..."
                  className="w-full bg-slate-900 border border-white/20 rounded-full py-2.5 pl-10 pr-4 text-xs focus:bg-slate-950 focus:border-[#2dd4bf]/50 outline-none transition-all placeholder:text-white/40 text-white font-bold"
                />
              </div>
            </div>

            {/* Category and Sort */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5 text-left flex flex-col">
                <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black">Filter Category</label>
                <CustomDropdown
                  value={selectedCategory}
                  onChange={setSelectedCategory}
                  options={categoryOptions}
                  className="w-full !rounded-2xl py-2.5 px-4 h-11 text-[10px] uppercase tracking-wider font-bold"
                  align="left"
                  listWidthClass="w-[calc(100vw-3rem)] min-w-[200px]"
                />
              </div>

              <div className="space-y-1.5 text-left flex flex-col">
                <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black">Sort Order</label>
                <div className="flex gap-2">
                  <CustomDropdown
                    value={sortBy}
                    onChange={(val) => setSortBy(val as any)}
                    options={sortOptions}
                    className="flex-1 w-full !rounded-2xl py-2.5 px-4 h-11 text-[10px] uppercase tracking-wider font-bold"
                    align="right"
                    listWidthClass="w-[calc(100vw-3rem)] min-w-[200px]"
                  />
                  <button
                    onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                    className="bg-white/5 border border-white/10 p-2.5 rounded-2xl hover:bg-white/10 text-white/65 active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 w-11 h-11"
                  >
                    {sortOrder === 'asc' ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Actions Grid */}
            <div className="space-y-2 text-left">
              <label className="text-[9px] uppercase tracking-widest text-[#2dd4bf] font-black block mb-2">Actions</label>
              
              <div className="grid grid-cols-2 gap-2.5">
                <button 
                  onClick={() => {
                    handleShuffleFocus();
                    setMobileMenuOpen(false);
                  }}
                  disabled={!zikrs || zikrs.length === 0}
                  className="p-3 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 text-white flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-30 text-[10px] uppercase font-bold tracking-wider"
                >
                  <Shuffle size={14} />
                  <span>Shuffle</span>
                </button>

                <button 
                  onClick={() => {
                    setShowAiCompanion(true);
                    setMobileMenuOpen(false);
                  }}
                  className="p-3 bg-gradient-to-r from-teal-500/10 to-brand/10 border border-[#2dd4bf]/20 text-[#2dd4bf] rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all hover:from-teal-500/20 text-[10px] uppercase font-bold tracking-wider"
                >
                  <Sparkles size={14} className="animate-pulse" />
                  <span>AI Dua</span>
                </button>

                <button 
                  onClick={() => {
                    setShowJournal(true);
                    setMobileMenuOpen(false);
                  }}
                  className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all hover:bg-amber-500/20 text-[10px] uppercase font-bold tracking-wider"
                >
                  <BookOpen size={14} />
                  <span>Journal</span>
                </button>

                {isAdmin && (
                  <button 
                    onClick={() => {
                      setModalMode({ mode: 'add' });
                      setMobileMenuOpen(false);
                    }}
                    className="p-3 bg-white/10 hover:bg-white/25 border border-white/10 text-white rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all text-[10px] uppercase font-bold tracking-wider"
                  >
                    <Plus size={14} />
                    <span>Add New</span>
                  </button>
                )}
              </div>

              {/* Start Queue / Stop Playback Button full width */}
              <button 
                onClick={() => {
                  playSequential();
                  setMobileMenuOpen(false);
                }}
                className={cn(
                  "w-full py-3.5 rounded-2xl text-[10px] uppercase tracking-widest font-black transition-all shadow-lg flex items-center justify-center gap-2 mt-4 cursor-pointer",
                  isPlayingAll 
                    ? "bg-red-500 text-white shadow-red-500/20" 
                    : "bg-brand text-slate-900 shadow-brand/30 hover:scale-[1.01]"
                )}
              >
                {isPlayingAll ? <Pause size={14} /> : <Play size={14} />}
                <span>{isPlayingAll ? 'Stop Player' : 'Begin Queue'}</span>
              </button>

              {/* Sign Out Button full width */}
              <button 
                onClick={() => {
                  handleSignOut();
                  setMobileMenuOpen(false);
                }}
                className="w-full py-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl font-bold text-[10px] uppercase tracking-widest hover:bg-red-500/20 flex items-center justify-center gap-2 mt-2.5 cursor-pointer"
              >
                <LogOut size={14} />
                Sign Out Journey
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 flex w-full px-0 overflow-hidden z-10 relative">
        {/* Playback Queue Panel */}
        <AnimatePresence>
          {showQueue && (
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="absolute right-0 top-0 bottom-0 w-[400px] glass-side backdrop-blur-3xl z-50 p-8 shadow-2xl border-l border-white/10 flex flex-col"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <ListMusic className="text-brand" size={24} />
                  <h3 className="text-sm font-black tracking-widest uppercase text-white">Playback Queue</h3>
                </div>
                <div className="flex items-center gap-4">
                  <button onClick={() => setQueue([])} className="text-[10px] border border-white/10 px-3 py-1 rounded-full uppercase tracking-widest text-white/30 hover:bg-white/5">Clear All</button>
                  <button onClick={() => setShowQueue(false)} className="text-white/40 hover:text-white"><X size={20} /></button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-hide">
                {queue.map((q, idx) => (
                  <motion.div 
                    layout
                    key={`${q.id}-queue-${idx}`}
                    className={cn(
                      "group p-4 rounded-2xl border flex items-center gap-4 transition-all",
                      currentIndex === idx ? "bg-brand/10 border-brand/50 text-brand" : "bg-white/5 border-white/5 hover:bg-white/10"
                    )}
                  >
                    <div className="text-xs font-mono opacity-20">{ (idx + 1).toString().padStart(2, '0') }</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-serif truncate font-medium">{q.text}</div>
                      <div className="text-[9px] uppercase tracking-widest opacity-40 mt-0.5">{(q.translation || 'Sacred intent').slice(0, 30)}...</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col gap-1">
                        <button 
                          onClick={() => moveQueueItem(idx, idx - 1)}
                          disabled={idx === 0}
                          className="p-1 hover:text-brand disabled:opacity-0 transition-all"
                        >
                          <SkipBack size={10} className="rotate-90" />
                        </button>
                        <button 
                          onClick={() => moveQueueItem(idx, idx + 1)}
                          disabled={idx === queue.length - 1}
                          className="p-1 hover:text-brand disabled:opacity-0 transition-all"
                        >
                          <SkipForward size={10} className="rotate-90" />
                        </button>
                      </div>
                      {currentIndex === idx ? (
                        <AudioBars />
                      ) : (
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button onClick={() => playSingle(q)} className="p-1.5 hover:text-white"><PlayCircle size={14} /></button>
                           <button onClick={() => removeFromQueue(q.id)} className="p-1.5 hover:text-red-400"><Trash2 size={14} /></button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                {queue.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-20 grayscale">
                    <ListMusic size={48} />
                    <p className="text-xs font-medium tracking-widest uppercase">The path is clear.<br/>Add divine words to begin.</p>
                  </div>
                )}
              </div>

              <div className="mt-8 pt-8 border-t border-white/5 space-y-4">
                <button 
                  onClick={playSequential}
                  disabled={queue.length === 0}
                  className="w-full py-4 bg-brand text-slate-900 rounded-2xl font-black uppercase tracking-widest text-xs disabled:opacity-20"
                >
                  {isPlayingAll ? 'Stop Player' : 'Begin Sequential Play'}
                </button>
                <button 
                  onClick={() => setQueue(filteredZikrs)}
                  className="w-full py-3 bg-white/5 border border-white/10 text-white/40 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-white/10"
                >
                  Load All into Queue
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {/* Settings Panel */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              key="settings-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] z-45 cursor-zoom-out"
            />
          )}
          {showSettings && (
            <motion.div 
              key="settings-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="absolute right-0 top-0 bottom-0 w-80 glass z-50 p-8 shadow-2xl border-l border-white/10 space-y-10 overflow-y-auto settings-scrollbar"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black tracking-widest uppercase text-brand">Settings & Themes</h3>
                <button onClick={() => setShowSettings(false)} className="text-white/40 hover:text-white"><X size={20} /></button>
              </div>

              <div className="space-y-6">
                {/* Visual Theme Settings Block */}
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-widest text-white/30 font-bold block">Visual Theme</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'midnight', label: 'Cosmic Slate', dot: 'bg-[#2dd4bf] border-[#2dd4bf]/40' },
                      { id: 'emerald', label: 'Emerald Oasis', dot: 'bg-[#10b981] border-[#10b981]/40' },
                      { id: 'velvet', label: 'Velvet Horizon', dot: 'bg-[#d946ef] border-[#d946ef]/40' },
                      { id: 'obsidian', label: 'Slate Obsidian', dot: 'bg-[#f1f5f9] border-[#f1f5f9]/40' },
                      { id: 'crystal', label: 'Crystal Freeze ✧', dot: 'bg-[#06b6d4] border-[#06b6d4]/40' },
                      { id: 'glass', label: 'Satin Glass ❄', dot: 'bg-[#f472b6] border-[#f472b6]/40' },
                      { id: 'ivory', label: 'Warm Ivory ☼', dot: 'bg-[#ca8a04] border-[#ca8a04]/40' },
                      { id: 'rose', label: 'Rose Sunrise ☼', dot: 'bg-[#db2777] border-[#db2777]/40' },
                    ].map((t) => (
                      <button 
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setActiveTheme(t.id as any);
                          setAutoThemeSwitch(false);
                        }}
                        className={cn(
                          "px-3 py-3 rounded-xl border text-[10px] transition-all flex items-center gap-2 font-bold uppercase tracking-tight text-left",
                          activeTheme === t.id ? "bg-brand/10 border-brand text-brand" : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10"
                        )}
                      >
                        <div className={cn("w-2.5 h-2.5 rounded-full border shadow-sm shrink-0", t.dot)} />
                        <span className="truncate">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-6 border-t border-white/5">
                  <label className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Divine Voices</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'Charon', label: 'Charon (Male)', color: 'bg-blue-500' },
                      { id: 'Puck', label: 'Puck (Male)', color: 'bg-indigo-500' },
                      { id: 'Fenrir', label: 'Fenrir (Male)', color: 'bg-slate-500' },
                    ].map((v) => (
                      <button 
                        key={v.id}
                        onClick={() => setVoice(v.id)}
                        className={cn(
                          "px-3 py-3 rounded-xl border text-[10px] transition-all flex items-center gap-2 font-bold uppercase tracking-tight",
                          voice === v.id ? "bg-brand/10 border-brand text-brand" : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10"
                        )}
                      >
                        <div className={cn("w-1.5 h-1.5 rounded-full shadow-sm", v.color)} />
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Playback Speed</label>
                    <span className="text-xs font-mono text-brand font-bold">{playbackSpeed}x</span>
                  </div>
                  <div className="flex gap-2">
                    {[0.5, 0.8, 1.0, 1.25, 1.5, 2.0].map(s => (
                       <button 
                        key={s}
                        onClick={() => setPlaybackSpeed(s)}
                        className={cn(
                          "flex-1 py-2 rounded-lg border text-[10px] font-mono transition-all",
                          playbackSpeed === s ? "bg-brand/10 border-brand text-brand" : "bg-white/5 border-white/5 text-white/20 hover:text-white"
                        )}
                       >
                         {s}x
                       </button>
                    ))}
                  </div>
                  <input 
                    type="range" 
                    min="0.5" 
                    max="2" 
                    step="0.1" 
                    value={playbackSpeed}
                    onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                    className="w-full accent-brand bg-white/10 h-1 rounded-full outline-none opacity-50 hover:opacity-100 transition-opacity"
                  />
                  {currentZikr && (() => {
                    const suggestion = getOptimalSpeedSuggestion(currentZikr);
                    const isApplied = Math.abs(playbackSpeed - suggestion.speed) < 0.01;
                    return (
                      <div className="p-3 bg-white/[0.03] border border-white/5 rounded-xl space-y-1 text-left text-[10px] mt-2">
                        <div className="flex justify-between items-center text-brand font-bold uppercase tracking-wider text-[8px]">
                          <span>Rhythm Suggestion ({currentZikr.text.split(' ').slice(0, 2).join(' ')}...)</span>
                          <span>{suggestion.label}</span>
                        </div>
                        <p className="text-white/40 leading-normal text-[9px] font-sans">{suggestion.reason}</p>
                        {!isApplied && (
                          <button
                            type="button"
                            onClick={() => setPlaybackSpeed(suggestion.speed)}
                            className="mt-1.5 w-full py-1 text-slate-900 bg-brand font-black rounded-lg uppercase text-[8px] tracking-wider hover:opacity-90 cursor-pointer"
                          >
                            Set Suggested Speed ({suggestion.speed}x)
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Queue Transition Settings Block */}
                <div className="space-y-4 pt-6 border-t border-white/5 text-left">
                  <label className="text-[10px] uppercase tracking-widest text-brand font-black block">Queue Transitions</label>
                  
                  {/* Chime Between Items Toggle */}
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 max-w-[70%]">
                      <label className="text-[9px] tracking-wider uppercase text-white/40 font-semibold select-none block">
                        Transition Chime
                      </label>
                      <p className="text-[9px] text-white/30 leading-normal font-sans">
                        Plays a very subtle, soft chime between Zikr items in the queue.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setChimeBetweenItems(!chimeBetweenItems)}
                      className={cn(
                        "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                        chimeBetweenItems ? "bg-teal-600/80 hover:bg-teal-600" : "bg-white/10 hover:bg-white/15"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                          chimeBetweenItems ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  {/* Crossfade Duration Setting */}
                  <div className="space-y-2 pt-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[9px] uppercase tracking-wider text-white/40 font-semibold select-none">Crossfade Duration</label>
                      <span className="text-xs font-mono text-brand font-bold">
                        {crossfadeDuration === 0 ? "0.0s (Natural Break)" : `${crossfadeDuration.toFixed(1)}s`}
                      </span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="2" 
                      step="0.1" 
                      value={crossfadeDuration}
                      onChange={(e) => setCrossfadeDuration(parseFloat(e.target.value))}
                      className="w-full accent-brand bg-white/10 h-1 rounded-full outline-none opacity-50 hover:opacity-100 transition-opacity"
                    />
                    <div className="flex justify-between text-[8px] text-white/20 font-mono">
                      <span>0.0s (None)</span>
                      <span>1.0s</span>
                      <span>2.0s</span>
                    </div>
                  </div>
                </div>

                {/* Sleep Timer Settings Block */}
                <div className="space-y-3 pt-6 border-t border-white/5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Sleep Timer</label>
                    {sleepTimeRemaining !== null && (
                      <span className="text-xs font-mono text-[#2dd4bf] font-semibold animate-pulse">
                        {Math.floor(sleepTimeRemaining / 60)}m {sleepTimeRemaining % 60}s
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {[15, 30, 60].map(m => (
                      <button 
                        type="button"
                        key={m}
                        onClick={() => {
                          if (sleepTimer === m) {
                            setSleepTimer(null);
                            setSleepTimeRemaining(null);
                          } else {
                            setSleepTimer(m);
                            setSleepTimeRemaining(m * 60);
                          }
                        }}
                        className={cn(
                          "flex-1 py-2.5 rounded-xl border text-[10px] font-mono font-bold transition-all",
                          sleepTimer === m ? "bg-brand/15 border-brand text-brand shadow-[0_0_10px_rgba(45,212,191,0.2)]" : "bg-white/5 border-white/5 text-white/30 hover:text-white"
                        )}
                      >
                        {m}m
                      </button>
                    ))}
                    {sleepTimer !== null && (
                      <button 
                        type="button"
                        onClick={() => {
                          setSleepTimer(null);
                          setSleepTimeRemaining(null);
                        }}
                        className="px-3 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/10 rounded-xl text-[10px] font-bold"
                        title="Cancel or reset active Sleep Timer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Night Mode & Warmer Eyeshield Settings */}
                <div className="space-y-4 pt-6 border-t border-white/5 text-left">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 max-w-[70%] text-left">
                      <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black block select-none">
                        Night Mode
                      </label>
                      <p className="text-[9px] text-white/30 leading-normal font-sans">
                        When the sleep timer is running, lowers volume level (≤15%), disables heavy motion/canvas animations, and shifts colors to warm eye-friendly amber shades.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNightModeEnabled(!nightModeEnabled)}
                      className={cn(
                        "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                        nightModeEnabled ? "bg-amber-600/80 hover:bg-amber-600" : "bg-white/10 hover:bg-white/15"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                          nightModeEnabled ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>
                  {isNightModeActive && (
                    <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-center text-[9px] text-amber-300 font-bold uppercase tracking-wider animate-pulse font-mono">
                      ☾ Night Mode Active (Silent & Ambient Warm)
                    </div>
                  )}
                </div>

                {/* Automated Theme Switcher Settings */}
                <div className="space-y-4 pt-6 border-t border-white/5 text-left">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 max-w-[70%] text-left">
                      <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black block select-none">
                        Auto Theme Switcher
                      </label>
                      <p className="text-[9px] text-white/30 leading-normal font-sans">
                        Transitions UI style from 'Cosmic Slate' (night) to 'Warm Ivory' (morning) automatically on your preferred hourly schedule.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAutoThemeSwitch(!autoThemeSwitch)}
                      className={cn(
                        "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                        autoThemeSwitch ? "bg-teal-600/80 hover:bg-teal-600" : "bg-white/10 hover:bg-white/15"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                          autoThemeSwitch ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  {autoThemeSwitch && (
                    <div className="space-y-3 pt-2 bg-white/[0.02] border border-white/5 p-3 rounded-xl">
                      <div className="space-y-1.5 text-left">
                        <div className="flex justify-between items-center text-[9px] uppercase tracking-wider text-white/40 font-semibold">
                          <span>Morning Shift (Warm Ivory)</span>
                          <span className="font-mono text-brand font-bold">{morningHour.toString().padStart(2, '0')}:00 AM</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="23"
                          step="1"
                          value={morningHour}
                          onChange={(e) => setMorningHour(parseInt(e.target.value, 10))}
                          className="w-full accent-brand bg-white/10 h-1 rounded-full outline-none opacity-50 hover:opacity-100 transition-opacity"
                        />
                      </div>

                      <div className="space-y-1.5 text-left">
                        <div className="flex justify-between items-center text-[9px] uppercase tracking-wider text-white/40 font-semibold">
                          <span>Night Shift (Cosmic Slate)</span>
                          <span className="font-mono text-brand font-bold">{(nightHour % 12 || 12)}:00 {nightHour >= 12 ? 'PM' : 'AM'} ({nightHour.toString().padStart(2, '0')}:00)</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="23"
                          step="1"
                          value={nightHour}
                          onChange={(e) => setNightHour(parseInt(e.target.value, 10))}
                          className="w-full accent-brand bg-white/10 h-1 rounded-full outline-none opacity-50 hover:opacity-100 transition-opacity"
                        />
                      </div>
                      
                      <div className="text-[8px] italic text-[#2dd4bf]/70 text-center font-mono select-none">
                        ✓ Will automatically swap themes based on local time
                      </div>
                    </div>
                  )}
                </div>

                {/* Daily Goal Settings Block */}
                <div className="space-y-3 pt-6 border-t border-white/5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Daily Tasbih Goal</label>
                    <span className="text-xs font-mono text-amber-500 font-bold">{dailyGoal} Taps</span>
                  </div>
                  <div className="flex gap-2">
                    {[33, 100, 500, 1000].map(g => (
                      <button 
                        type="button"
                        key={g}
                        onClick={() => handleSetDailyGoal(g)}
                        className={cn(
                          "flex-1 py-2 rounded-xl border text-[10px] font-mono font-bold transition-all",
                          dailyGoal === g ? "bg-amber-500/15 border-amber-500 text-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.2)]" : "bg-white/5 border-white/5 text-white/20 hover:text-white"
                        )}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                  <p className="text-[9px] text-white/30 leading-relaxed font-sans">
                    Setting a goal updates the gold threshold line on your progress chart.
                  </p>
                </div>

                {/* Zen Mode Settings Block (Contemplation Mode) */}
                <div className="space-y-3 pt-6 border-t border-white/5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black flex items-center gap-1.5">
                      <Sparkles size={11} className={cn(isZenMode && "animate-pulse")} />
                      Contemplation Mode
                    </label>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsZenMode(!isZenMode)}
                    className={cn(
                      "w-full px-4 py-3 rounded-2xl border text-[11px] font-bold uppercase tracking-wider flex items-center justify-between transition-all duration-300 shadow cursor-pointer",
                      isZenMode 
                        ? "bg-brand/15 border-brand text-brand shadow-brand/10" 
                        : "bg-white/5 border-white/5 text-white/45 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <span>Zen Mode</span>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[8px] font-mono tracking-widest font-black uppercase text-center",
                      isZenMode ? "bg-brand text-slate-950" : "bg-white/10 text-white/40"
                    )}>
                      {isZenMode ? 'Active' : 'Off'}
                    </span>
                  </button>
                  <p className="text-[9px] text-white/30 leading-relaxed font-sans">
                    Zen Mode simplifies the interface by hiding lists and sidebars, leaving only the currently active Zikr in a centered distraction-free canvas.
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    <div className="space-y-0.5 max-w-[70%]">
                      <label className="text-[9px] tracking-wider uppercase text-white/40 font-semibold select-none text-left block">
                        Auto-exit Zen Mode
                      </label>
                      <p className="text-[9px] text-white/30 leading-normal font-sans text-left">
                        Automatically closes Zen Mode once the playing recitation completes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAutoExitZenMode(!autoExitZenMode)}
                      className={cn(
                        "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                        autoExitZenMode ? "bg-teal-600/80 hover:bg-teal-600" : "bg-white/10 hover:bg-white/15"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                          autoExitZenMode ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>
                </div>

                {/* Haptic Feedback Block */}
                <div className="space-y-4 pt-6 border-t border-white/5 text-left">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 max-w-[70%]">
                      <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black block select-none">
                        Haptic Feedback
                      </label>
                      <p className="text-[9px] text-white/30 leading-normal font-sans text-left">
                        Enables a physical vibration/tap response on compatible mobile devices upon incrementing Tasbih counters.
                      </p>
                    </div>
                    <button
                      type="button"
                      id="toggle-haptic"
                      onClick={() => {
                        const nextVal = !hapticEnabled;
                        setHapticEnabled(nextVal);
                        if (nextVal && typeof navigator !== 'undefined' && navigator.vibrate) {
                          try { navigator.vibrate(30); } catch (e) {}
                        }
                      }}
                      className={cn(
                        "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                        hapticEnabled ? "bg-teal-600/80 hover:bg-teal-600" : "bg-white/10 hover:bg-white/15"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                          hapticEnabled ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>
                </div>

                {/* Dhikr Reminder Settings Block */}
                <div className="space-y-3 pt-6 border-t border-white/5 text-left">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black flex items-center gap-1.5">
                      <Bell size={11} className={cn(remindersEnabled && "animate-bounce")} />
                      Dhikr Reminder Engine
                    </label>
                    <button
                      type="button"
                      id="toggle-reminders"
                      onClick={() => setRemindersEnabled(!remindersEnabled)}
                      className={cn(
                        "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                        remindersEnabled ? "bg-teal-600/80 hover:bg-teal-600" : "bg-white/10 hover:bg-white/15"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                          remindersEnabled ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>
                  <p className="text-[9px] text-white/30 leading-relaxed font-sans">
                    Get gentle audio nudges at regular intervals to return to a state of mindfulness and remembrance.
                  </p>

                  {remindersEnabled && (
                    <div className="space-y-3 pt-1">
                      {/* Interval select */}
                      <div className="space-y-1.5">
                        <span className="text-[9px] tracking-wider uppercase text-white/40 font-semibold">Reminder Interval</span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[15, 30, 60, 120].map(mins => (
                            <button
                              type="button"
                              key={mins}
                              onClick={() => setReminderInterval(mins)}
                              className={cn(
                                "py-1.5 rounded-lg border text-[9px] font-mono font-bold transition-all shrink-0 cursor-pointer",
                                reminderInterval === mins 
                                  ? "bg-teal-500/15 border-teal-500 text-teal-400" 
                                  : "bg-white/5 border-white/5 text-white/30 hover:text-white"
                              )}
                            >
                              {mins}m
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Ambient Chime selection */}
                      <div className="space-y-1.5">
                        <span className="text-[9px] tracking-wider uppercase text-white/40 font-semibold">Ambient Sound Chime</span>
                        <div className="space-y-1">
                          {[
                            { id: 'tibetan-bowl', label: 'Tibetan Healing Bowl' },
                            { id: 'sacred-bell', label: 'Sacred Cathedral Bell' },
                            { id: 'cosmic-glass', label: 'Cosmic Glass Shimmer' },
                            { id: 'zen-gong', label: 'Zen Meditative Gong' },
                            { id: 'minimalist-pluck', label: 'Minimalist Wood Pluck' }
                          ].map(s => (
                            <div key={s.id} className="flex items-center justify-between p-2 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all">
                              <button
                                type="button"
                                onClick={() => setReminderSound(s.id)}
                                className="flex items-center gap-2 text-left text-[10px] text-white/70 hover:text-white shrink-0 cursor-pointer"
                              >
                                <div className={cn(
                                  "w-3 h-3 rounded-full border flex items-center justify-center",
                                  reminderSound === s.id ? "border-teal-500" : "border-white/20"
                                )}>
                                  {reminderSound === s.id && <div className="w-1.5 h-1.5 rounded-full bg-teal-400" />}
                                </div>
                                <span className={cn(reminderSound === s.id ? "text-teal-400 font-bold" : "")}>{s.label}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => playNotificationSound(s.id, getAudioVolume())}
                                className="px-2 py-1 text-[8px] font-mono text-white/40 hover:text-teal-400 border border-white/10 hover:border-teal-500/20 rounded bg-white/5 hover:bg-teal-500/10 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <Play size={8} /> Test
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Data Synchronization & Backup Settings Block */}
                <div className="space-y-3 pt-6 border-t border-white/5 text-left">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-black flex items-center gap-1.5">
                      <Database size={11} className={cn(!isLocalMode && "animate-pulse")} />
                      Data Synchronization
                    </label>
                    <button
                      type="button"
                      id="toggle-offline"
                      onClick={() => setOfflineMode(!isLocalMode)}
                      className={cn(
                        "w-10 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none relative shrink-0 cursor-pointer flex items-center",
                        !isLocalMode ? "bg-teal-600/80 hover:bg-teal-600" : "bg-white/10 hover:bg-white/15"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 transform",
                          !isLocalMode ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>
                  
                  <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                    <div className="flex items-center gap-1.5">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        isLocalMode ? "bg-amber-500 animate-pulse" : "bg-emerald-500 animate-pulse"
                      )} />
                      <span className="text-[10px] font-mono font-bold tracking-wider">
                        {isLocalMode ? "OFFLINE-FIRST MODE" : "ONLINE CLOUD SYNC"}
                      </span>
                    </div>
                    <p className="text-[9px] text-white/40 leading-relaxed font-sans">
                      {isLocalMode 
                        ? "All changes are saved instantly in your local browser storage. No data is backed up to our cloud databases." 
                        : "All your custom zikrs, counters, and favorites are synchronized in real-time with Firebase Firestore cloud security."}
                    </p>
                    
                    <div className="flex items-center justify-between text-[9px] text-white/30 font-mono pt-1 border-t border-white/5">
                      <span>Backup Status:</span>
                      <span className={cn(
                        "font-bold uppercase tracking-widest",
                        isLocalMode ? "text-amber-500" : "text-emerald-400"
                      )}>
                        {isLocalMode ? "Local Only (Safe)" : "Synced & Safe ☁"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Offline Media Sync Controls */}
              {isAdmin && (
                <div className="pt-8 border-t border-white/5 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Offline Storage</label>
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[8px] font-mono font-extrabold tracking-wider",
                    cacheStats.cachedCount === cacheStats.totalCount && cacheStats.totalCount > 0
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-white/5 text-white/40"
                  )}>
                    {cacheStats.cachedCount === cacheStats.totalCount ? "ALL SYNCED" : "PARTIAL CACHE"}
                  </span>
                </div>

                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-3">
                  <p className="text-[9px] text-white/45 leading-relaxed font-sans -mt-1">
                    Select a Divine Voice above, then click below to batch sync all audios offline for that voice.
                  </p>

                  <div className="flex items-center justify-between font-mono text-[10px] text-white/50">
                    <span className="flex items-center gap-1.5"><Database size={11} /> Voice "{voice}":</span>
                    <span className="font-bold text-white text-xs">{cacheStats.cachedCount} / {cacheStats.totalCount}</span>
                  </div>
                  
                  {/* Progress Line */}
                  <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-brand transition-all duration-500"
                      style={{ width: `${cacheStats.totalCount > 0 ? (cacheStats.cachedCount / cacheStats.totalCount) * 100 : 0}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button 
                      onClick={syncAllAudioOffline}
                      disabled={isSyncingAll}
                      className="py-2.5 bg-brand text-slate-900 rounded-xl font-bold text-[9px] uppercase tracking-widest disabled:opacity-40 transition-all hover:scale-[1.02] text-center shrink-0 cursor-pointer"
                    >
                      {isSyncingAll ? "Syncing..." : "Sync All"}
                    </button>
                    <button 
                      onClick={handleClearCache}
                      className="py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-xl font-bold text-[9px] uppercase tracking-widest transition-all text-center shrink-0 cursor-pointer"
                    >
                      Clear Cache
                    </button>
                  </div>
                </div>
              </div>
              )}

              {/* AI Backdrop Art Batch Sync Controls */}
              {isAdmin && (
                <div className="pt-8 border-t border-white/5 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Contemplative Visual Art</label>
                  {(() => {
                    const haveBackdropCount = zikrs.filter(z => z.imageBackdrop).length;
                    const totalCount = zikrs.length;
                    return (
                      <span className={cn(
                        "px-2 py-0.5 rounded text-[8px] font-mono font-extrabold tracking-wider",
                        haveBackdropCount === totalCount && totalCount > 0
                          ? "bg-purple-500/10 text-purple-400"
                          : "bg-white/5 text-white/40"
                      )}>
                        {haveBackdropCount} / {totalCount} PAINTED
                      </span>
                    );
                  })()}
                </div>

                <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-3">
                  <p className="text-[9px] text-white/45 leading-relaxed font-sans -mt-1">
                    Generate the spiritual backdrop paintings for all of your cards in a single batch.
                  </p>
                  
                  <div className="flex items-center justify-between font-mono text-[10px] text-white/50">
                    <span className="flex items-center gap-1.5"><Sparkles size={11} className="text-purple-400" /> Painted Backdrops:</span>
                    <span className="font-bold text-white text-xs">
                      {zikrs.filter(z => z.imageBackdrop).length} / {zikrs.length}
                    </span>
                  </div>
                  
                  {/* Progress Line */}
                  <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-purple-500 transition-all duration-500"
                      style={{ 
                        width: `${zikrs.length > 0 
                          ? (zikrs.filter(z => z.imageBackdrop).length / zikrs.length) * 100 
                          : 0}%` 
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 pt-2">
                    <button 
                      onClick={batchGenerateAllBackdrops}
                      disabled={isGeneratingAllBackdrops}
                      className="py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl font-bold text-[9px] uppercase tracking-widest disabled:opacity-40 transition-all hover:scale-[1.02] text-center shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isGeneratingAllBackdrops ? (
                        <>
                          <Sparkles size={11} className="animate-spin text-white" />
                          <span>Generating Art...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={11} className="text-white" />
                          <span>Generate All Backdrops ({zikrs.filter(z => !z.imageBackdrop).length} missing)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
              )}

              <div className="pt-10 border-t border-white/5 space-y-4">
                <p className="text-[10px] leading-relaxed text-white/20 italic">
                  Changes apply to the next audio generated. Sequential playback will use these settings for each subsequent zikr.
                </p>

                {/* Real-time AI Tagging Tool Section */}
                {isAdmin && (
                  <>
                    <div className="pt-2">
                  <button 
                    onClick={async () => {
                      const confirmAll = window.confirm(
                        "✨ AI Theological Tagging ✨\n\nWould you like to analyze and assign gorgeous theological tags (such as PEACE, MERCY, GLORY, FORGIVENESS) to ALL of your cards? \n\nClick 'OK' to run dynamic AI tagging for ALL cards.\nClick 'Cancel' to only tag cards that currently have NO tags."
                      );
                      setIsTagging(true);
                      try {
                        const updated = await autoTagMissingZikrs(confirmAll);
                        if (updated > 0) {
                          alert(`🌿 Successfully tagged ${updated} Zikr card(s) with beautiful AI-theological categories!`);
                        } else {
                          alert("✨ Your cards are already fully tagged!");
                        }
                      } catch (e: any) {
                        console.error(e);
                        alert("Could not update card tags. Please check your internet connection.");
                      } finally {
                        setIsTagging(false);
                      }
                    }}
                    disabled={isTagging}
                    className="w-full py-3 bg-brand/10 border border-brand/20 text-brand hover:bg-brand/20 rounded-xl text-[10px] uppercase tracking-[0.2em] font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {isTagging ? (
                      <span>Analyzing & Tagging...</span>
                    ) : (
                      <>
                        <Tag size={11} className="shrink-0" />
                        <span>AI Auto-Tag Cards</span>
                      </>
                    )}
                  </button>
                  <p className="text-[9px] text-white/20 mt-2 text-center">Uses Gemini AI to generate customized uppercase theological tags (such as PEACE, GLORY, MERCY, FORGIVENESS) for your cards.</p>
                </div>

                <div className="pt-2 border-t border-white/5">
                  <button 
                    onClick={async () => {
                      const added = await syncDefaultZikrs();
                      alert(added ? `Successfully restored ${added} missing items.` : "Your list matches the default collection.");
                    }}
                    className="w-full py-3 bg-white/5 border border-white/10 text-white hover:bg-white/10 rounded-xl text-[10px] uppercase tracking-[0.2em] font-bold transition-all"
                  >
                    Restore Missing Texts
                  </button>
                  <p className="text-[9px] text-white/20 mt-2 text-center">Use this if the initial 63 texts did not load fully.</p>
                </div>
                  </>
                )}

                {/* Export Data & Records Block */}
                {isAdmin ? (
                  <div className="space-y-3 pt-6 border-t border-white/5">
                  <label className="text-[10px] uppercase tracking-widest text-white/30 font-bold flex items-center gap-1.5">
                    <Database size={11} className="text-brand" />
                    Data & Records Export
                  </label>
                  
                  <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-3.5">
                    <p className="text-[9px] text-white/45 leading-relaxed font-sans -mt-1">
                      Download your daily counts history and full database items including synthesized audio files and backdrop artwork.
                    </p>

                    <div className="space-y-2">
                      <button 
                        onClick={downloadCountHistoryReport}
                        className="w-full py-2.5 bg-brand/10 border border-brand/20 hover:bg-brand/20 text-brand rounded-xl font-bold text-[9px] uppercase tracking-widest transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download size={11} />
                        Download Report (CSV)
                      </button>

                      <button 
                        onClick={exportDatabaseAndMedia}
                        disabled={isExportingData}
                        className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-[#2dd4bf] text-slate-950 hover:opacity-90 disabled:opacity-40 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_12px_rgba(45,212,191,0.15)]"
                      >
                        {isExportingData ? (
                          <>
                            <RefreshCw size={11} className="animate-spin" />
                            Exporting Packages...
                          </>
                        ) : (
                          <>
                            <Database size={11} />
                            Export Database (JSON)
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-[8px] text-white/20 text-center leading-relaxed font-sans">
                      The database export is PostgreSQL-ready and includes full schemas, user counters, custom backdrops and voice cached clips.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="pt-8 border-t border-white/5 space-y-3">
                  <div className="bg-white/[0.015] rounded-2xl p-5 border border-white/5 text-center space-y-3 hover:bg-white/[0.03] transition-all">
                    <div className="w-10 h-10 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto shadow-sm">
                      <Lock size={15} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-[11px] font-black text-white uppercase tracking-wider text-center">Admin-Only Controls</h4>
                      <p className="text-[9px] text-white/40 leading-relaxed max-w-[210px] mx-auto text-center font-sans">
                        Bulk AI backdrops, full JSON database exports, automated AI taggers, and offline voice caching are currently restricted to the Admin user.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

        {/* History & Sleep Timer Panel */}
        <AnimatePresence>
          {showHistoryTimerPanel && (
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="absolute right-0 top-0 bottom-0 w-80 glass z-50 p-8 shadow-2xl border-l border-white/10 space-y-8 overflow-y-auto settings-scrollbar"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History size={16} className="text-brand animate-pulse" />
                  <h3 className="text-sm font-black tracking-widest uppercase text-brand">History & Timer</h3>
                </div>
                <button 
                  type="button"
                  onClick={() => setShowHistoryTimerPanel(false)} 
                  className="text-white/40 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Sleep Timer section */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Contemplation Timer</span>
                  {sleepTimeRemaining !== null && (
                    <span className="text-xs font-mono text-cyan-400 font-extrabold animate-pulse">
                      {Math.floor(sleepTimeRemaining / 60)}m {sleepTimeRemaining % 60}s left
                    </span>
                  )}
                </div>

                <div className="bg-[#0c0f24]/60 border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="relative w-28 h-28 rounded-full border-4 border-dashed border-white/10 flex items-center justify-center">
                    <motion.div
                      animate={sleepTimer ? { rotate: 360 } : {}}
                      transition={sleepTimer ? { duration: 15, repeat: Infinity, ease: "linear" } : {}}
                      className="absolute inset-0 rounded-full border-4 border-brand/30 border-t-brand pointer-events-none"
                    />
                    <div className="flex flex-col items-center">
                      <Compass className={cn("w-8 h-8 text-white/30", sleepTimer && "text-brand animate-spin-slow")} />
                      <span className="text-[10px] font-bold font-mono tracking-wider mt-1 text-white/50">
                        {sleepTimer ? "RUNNING" : "SLEEP AUTO"}
                      </span>
                    </div>
                  </div>

                  <div className="w-full flex gap-1.5 pt-1.5">
                    {[15, 30, 60].map(m => (
                      <button 
                        type="button"
                        key={m}
                        onClick={() => {
                          if (sleepTimer === m) {
                            setSleepTimer(null);
                            setSleepTimeRemaining(null);
                          } else {
                            setSleepTimer(m);
                            setSleepTimeRemaining(m * 60);
                          }
                        }}
                        className={cn(
                          "flex-1 py-2 rounded-xl border text-[10px] font-mono font-bold transition-all",
                          sleepTimer === m 
                            ? "bg-brand/15 border-brand text-brand shadow-[0_0_8px_rgba(45,212,191,0.25)]" 
                            : "bg-white/5 border-white/5 text-white/30 hover:text-white"
                        )}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>

                  {sleepTimer !== null && (
                    <button 
                      type="button"
                      onClick={() => {
                        setSleepTimer(null);
                        setSleepTimeRemaining(null);
                      }}
                      className="w-full py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/10 rounded-xl text-[10px] font-bold transition-all"
                    >
                      Cancel Active Timer
                    </button>
                  )}
                </div>
              </div>

              {/* Recently Played History section */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <span className="text-[10px] uppercase tracking-widest text-white/30 font-bold block">Recently Played</span>
                {history.length > 0 ? (
                  <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto pr-1">
                    {history.map((zikr, idx) => {
                      const isCurrent = zikr.id === currentPlayingId;
                      return (
                        <button
                          type="button"
                          key={`${zikr.id}-${idx}`}
                          onClick={async () => {
                            stopCurrentAudio();
                            setIsPaused(false);
                            setCurrentPlaying(zikr.id);
                            // Play audio immediately
                            try {
                              incrementPlayCount(zikr.id);
                              // Trigger state update
                              const playStateUrl = await generateTTS(zikr.text, voice, playbackSpeed);
                              await playAudio(playStateUrl, playbackSpeed);
                            } catch (err) {
                              console.error("History play error:", err);
                            }
                          }}
                          className={cn(
                            "w-full text-left p-3 rounded-xl border transition-all hover:bg-white/[0.04] flex items-center justify-between gap-3 group/hist",
                            isCurrent 
                              ? "bg-brand/10 border-brand/35 text-brand" 
                              : "bg-white/[0.02] border-white/5 text-white"
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold truncate group-hover/hist:text-brand transition-colors">
                              {zikr.text}
                            </h4>
                            <p className="text-[9px] text-white/40 truncate italic mt-0.5">
                              {zikr.translation}
                            </p>
                          </div>
                          <div className="shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-white/5 group-hover/hist:bg-brand/10 text-white/40 group-hover/hist:text-brand transition-all">
                            <Play size={10} fill="currentColor" className="translate-x-[0.5px]" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 border border-dashed border-white/5 rounded-2xl text-center text-white/20 text-[10px] flex flex-col items-center justify-center gap-2">
                    <Compass size={24} className="opacity-10 animate-pulse" />
                    <span>No played sessions yet.</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sidebar */}
        <aside className={cn("w-80 border-r border-[#ffffff10] glass-side backdrop-blur-md p-8 overflow-y-auto settings-scrollbar hidden lg:block", isZenMode && "hidden lg:hidden")}>
          <div className="space-y-12">
            {/* Daily Session Focus Card */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[10px] uppercase tracking-[0.2em] text-brand font-black flex items-center gap-1.5">
                  <Dices size={12} className="text-brand animate-pulse" />
                  Session Focus
                </h2>
                <button
                  onClick={handleShuffleFocus}
                  disabled={!zikrs || zikrs.length === 0}
                  className="px-2.5 py-1 bg-brand/10 border border-brand/20 hover:border-brand/50 hover:bg-brand/20 text-brand text-[9px] uppercase font-bold tracking-wider rounded-md transition-all flex items-center gap-1 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Shuffle size={9} />
                  Shuffle
                </button>
              </div>

              {focusZikr ? (
                <div className="relative group overflow-hidden rounded-[1.5rem] border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.01] hover:border-brand/40 hover:bg-white/[0.06] transition-all duration-300 p-5 shadow-[0_4px_30px_rgba(0,0,0,0.2)]">
                  {/* Subtle color highlight blur */}
                  <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-brand/10 filter blur-xl pointer-events-none opacity-50 group-hover:bg-brand/20 transition-all duration-300" />
                  
                  <div className="text-center space-y-3.5 relative z-10">
                    <div className="flex flex-col items-center gap-1.5">
                      <span className="text-[8px] uppercase tracking-[0.25em] font-extrabold text-[#2dd4bf]/70 bg-brand/10 px-2.5 py-0.5 rounded-full pointer-events-none">
                        Focused Target
                      </span>
                      <select
                        value={focusZikrId || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFocusZikrId(val);
                          localStorage.setItem('barakah_daily_focus_id', val);
                        }}
                        className="bg-[#0b0f19] border border-white/10 hover:border-[#2dd4bf]/40 focus:border-[#2dd4bf] text-[9.5px] text-[#2dd4bf] font-black uppercase tracking-wider rounded-lg px-2.5 py-1.5 outline-none cursor-pointer text-center font-sans max-w-[180px] truncate select-none shadow-inner transition-colors"
                      >
                        {zikrs.map((z, idx) => (
                          <option key={`${z.id}-${idx}`} value={z.id} className="bg-[#0b0f19] text-white font-sans text-[10px] py-1">
                            {z.text.slice(0, 18)}... ({z.translation.slice(0, 20)}...)
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="text-2xl font-serif text-white font-semibold leading-relaxed px-1 leading-normal tracking-wide py-2 break-words">
                      {focusZikr.text}
                    </div>

                    {focusZikr.transliteration && (
                      <div className="text-[10px] font-medium text-amber-200/90 leading-normal italic line-clamp-2 px-1">
                        "{focusZikr.transliteration}"
                      </div>
                    )}

                    <div className="text-[10px] text-white/50 leading-relaxed line-clamp-3 px-1 border-t border-white/5 pt-3">
                      {focusZikr.translation}
                    </div>

                    <button
                      onClick={() => {
                        triggerFocusSession(focusZikr);
                      }}
                      className="w-full mt-2 py-2 px-4 rounded-xl bg-gradient-to-r from-brand to-teal-400 text-slate-950 font-black text-[10px] tracking-widest uppercase hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 shadow-md cursor-pointer flex items-center justify-center gap-2"
                    >
                      <PlayCircle size={12} fill="currentColor" className="text-slate-950" />
                      Recite & Focus
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-white/20 italic text-center py-6 border border-dashed border-white/10 rounded-2xl">
                  Add more Zikr entries to start a focus point
                </div>
              )}
            </div>

            {/* Daily & Weekly Target Analytics Ring */}
            {(() => {
              const todayDateKey = getTodayDateKey();
              const todayCountsList = dailyCounts[todayDateKey] || {};
              const todayTotalTaps = Object.values(todayCountsList).reduce((sum: number, val: any) => sum + (val || 0), 0);
              const dailyPercentage = Math.min(100, Math.round((todayTotalTaps / dailyGoal) * 100)) || 0;
              const weeklyTotalTaps = chartData.reduce((acc, curr) => acc + curr.count, 0);

              return (
                <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.015] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
                  {/* Decorative Subtle glow */}
                  <div className="absolute -top-12 -left-12 w-32 h-32 rounded-full bg-[#2dd4bf]/5 blur-3xl pointer-events-none" />
                  
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2dd4bf] animate-ping" />
                      Daily Target
                    </h2>
                    <span className="text-[9px] font-mono text-white/60 uppercase tracking-widest font-extrabold bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
                      {dailyPercentage}% MET
                    </span>
                  </div>

                  <div className="flex items-center gap-5">
                    {/* Visual Circular indicator */}
                    <div className="relative w-[84px] h-[84px] flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90">
                        {/* Background Circle */}
                        <circle
                          cx="42"
                          cy="42"
                          r="36"
                          className="stroke-white/5"
                          strokeWidth="6"
                          fill="transparent"
                        />
                        {/* Glowing Track backdrop */}
                        <circle
                          cx="42"
                          cy="42"
                          r="36"
                          className="stroke-[#2dd4bf]/20 filter blur-[1px] transition-all duration-700 ease-out"
                          strokeWidth="6"
                          fill="transparent"
                          strokeDasharray={226.19}
                          strokeDashoffset={226.19 - (226.19 * dailyPercentage) / 100}
                        />
                        {/* Primordial Progress Circle */}
                        <circle
                          cx="42"
                          cy="42"
                          r="36"
                          className="stroke-[#2dd4bf] transition-all duration-700 ease-out"
                          strokeWidth="5"
                          strokeLinecap="round"
                          fill="transparent"
                          strokeDasharray={226.19}
                          strokeDashoffset={226.19 - (226.19 * dailyPercentage) / 100}
                        />
                      </svg>
                      
                      {/* Inside Text */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-sm font-sans font-black text-white leading-none">
                          {todayTotalTaps}
                        </span>
                        <span className="text-[8px] font-mono uppercase tracking-widest text-white/40 mt-0.5">
                          / {dailyGoal}
                        </span>
                      </div>
                    </div>

                    {/* Legend and Secondary Statistics */}
                    <div className="space-y-2.5 flex-1 min-w-0">
                      <div>
                        <p className="text-[10px] text-white/40 font-medium">Daily Devotion Goal</p>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-base font-extrabold text-white font-serif">{todayTotalTaps}</span>
                          <span className="text-[10px] text-white/50 font-medium font-sans">taps</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-white/5 pt-2">
                        <div>
                          <span className="text-[8px] uppercase tracking-wider text-white/30 block font-mono">WEEK SUM</span>
                          <span className="text-xs font-bold text-white font-mono">{weeklyTotalTaps}</span>
                        </div>
                        <div>
                          <span className="text-[8px] uppercase tracking-wider text-white/30 block font-mono">STATUS</span>
                          <span className="text-[8px] uppercase font-black text-[#2dd4bf] block truncate tracking-widest font-sans mt-0.5">
                            {dailyPercentage >= 100 ? '⭐ done' : 'active'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Export Weekly PDF Summary Button */}
                  <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between gap-4">
                    <div className="text-[9px] text-white/45 leading-tight">
                      Export your weekly progress & journal reflections
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const journalEntries = useJournalStore.getState().entries;
                        generateWeeklyPDFReport({
                          user,
                          userCategory,
                          dailyGoal,
                          streakStats,
                          chartData,
                          dailyCounts,
                          zikrs,
                          entries: journalEntries
                        });
                      }}
                      className="flex items-center gap-1.5 bg-brand/10 hover:bg-brand/20 text-brand border border-brand/25 hover:border-brand/45 px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-200 cursor-pointer active:scale-95 shrink-0 shadow-[0_2px_10px_rgba(45,212,191,0.05)] hover:shadow-[0_4px_15px_rgba(45,212,191,0.15)]"
                    >
                      <FileText size={11} className="stroke-[2.5]" />
                      <span>Export PDF</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Daily Streak Card */}
            {(() => {
              const { count, label, icon, badgeClass } = streakStats;
              return (
                <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-white/[0.03] to-white/[0.015] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
                  {/* Glowing decorative background aura */}
                  <div className="absolute -bottom-10 -right-10 w-28 h-28 rounded-full bg-amber-500/5 blur-2xl pointer-events-none" />
                  
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black flex items-center gap-1.5">
                      <span className="text-amber-500">🔥</span>
                      Devotional Streak
                    </h2>
                    <span className={cn("text-[8px] font-mono uppercase tracking-widest font-black px-2 py-0.5 rounded-full border", badgeClass)}>
                      {label}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Visual Badge Slot */}
                    <div className="relative w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-3xl shadow-inner select-none shrink-0">
                      {icon}
                      {count > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-mono font-black text-slate-950 shadow">
                          {count}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-black text-white font-serif flex items-center gap-1">
                        {count} {count === 1 ? 'Day' : 'Days'} Active
                      </p>
                      <p className="text-[9px] text-white/40 leading-relaxed font-sans mt-0.5">
                        {count === 0 
                          ? "Complete today's custom loop target to kickstart your daily streak."
                          : `Masha'Allah! You have maintained a consistent lock on your spiritual goal.`
                        }
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Weekly Habit Calendar */}
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-white/[0.03] to-white/[0.015] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black flex items-center gap-1.5">
                  <span className="text-amber-500">📅</span>
                  Weekly Tasbih Habit
                </h2>
                <span className="text-[9px] font-mono font-bold text-[#2dd4bf] bg-[#2dd4bf]/10 px-2.5 py-0.5 rounded-full border border-[#2dd4bf]/20">
                  {chartData.filter(d => d.count >= dailyGoal).length}/7 Days Done
                </span>
              </div>

              {/* 7-day Habit Calendar Dots/Checkmarks */}
              <div className="grid grid-cols-7 gap-1.5 mt-2">
                {chartData.map((day, idx) => {
                  const isMet = day.count >= dailyGoal;
                  const isToday = idx === 6; // last item is always today
                  
                  return (
                    <div key={day.dateKey} className="flex flex-col items-center gap-1.5 col-span-1">
                      <span className={cn(
                        "text-[9px] font-mono tracking-tighter uppercase",
                        isToday ? "text-[#2dd4bf] font-black" : "text-white/40"
                      )}>
                        {day.dayName.slice(0, 2)}
                      </span>
                      
                      <div 
                        title={`${day.label}: ${day.count} / ${dailyGoal} counts`}
                        className={cn(
                          "relative w-7 h-7 rounded-lg flex items-center justify-center border transition-all duration-300 group cursor-pointer",
                          isMet 
                            ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.1)] hover:bg-emerald-500/20" 
                            : isToday
                              ? "bg-white/5 border-[#2dd4bf]/30 text-[#2dd4bf] hover:bg-white/10"
                              : "bg-white/[0.02] border-white/10 text-white/50 hover:bg-white/5 hover:text-white"
                        )}
                      >
                        {isMet ? (
                          <Check size={11} className="stroke-[3.5]" />
                        ) : (
                          <span className="text-[8px] font-mono tracking-tighter scale-90 font-bold text-white/60 group-hover:text-white">
                            {Math.round((day.count / (dailyGoal || 1)) * 100) >= 100 
                              ? "100" 
                              : Math.round((day.count / (dailyGoal || 1)) * 100)}
                            %
                          </span>
                        )}
                        
                        {/* Interactive Tooltip on hover */}
                        <div className="absolute bottom-full mb-1.5 hidden group-hover:block z-50 pointer-events-none">
                          <div className="bg-slate-950/95 border border-white/10 text-[9px] text-white px-2 py-1 rounded shadow-lg whitespace-nowrap">
                            <p className="font-bold">{day.label} {isToday ? "(Today)" : ""}</p>
                            <p className="font-mono text-white/60">{day.count} / {dailyGoal} taps</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Progress bar under the calendar */}
              <div className="mt-4 pt-4 border-t border-white/5 space-y-1.5">
                <div className="flex justify-between text-[9px] font-mono text-white/40">
                  <span>Weekly Goal Met</span>
                  <span className="text-white/80 font-bold font-mono">
                    {Math.round((chartData.filter(d => d.count >= dailyGoal).length / 7) * 100)}%
                  </span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-[#2dd4bf] rounded-full transition-all duration-500"
                    style={{ width: `${(chartData.filter(d => d.count >= dailyGoal).length / 7) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Weekly Activity Progress */}
            <div className="space-y-5 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between">
                <h2 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black flex items-center gap-2">
                  <TrendingUp size={12} className="text-brand" />
                  Weekly Progress
                </h2>
                <span className="px-2 py-0.5 bg-brand/10 text-brand text-[8px] tracking-wider rounded font-mono font-bold uppercase">
                  Last 7 Days
                </span>
              </div>
              
              <div className="bg-white/[0.015] border border-white/[0.05] rounded-2xl p-4 space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-[10px] text-white/40">Total Taps</div>
                    <div className="text-xl font-extrabold text-white font-serif mt-0.5">
                      {chartData.reduce((acc, curr) => acc + curr.count, 0)} <span className="text-[10px] font-sans text-brand font-normal uppercase tracking-wider">Taps</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-white/40">Daily Avg</div>
                    <div className="text-xs font-mono font-bold text-white/80 mt-0.5">
                      {Math.round(chartData.reduce((acc, curr) => acc + curr.count, 0) / 7)}
                    </div>
                  </div>
                </div>

                <div className="h-28 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={chartData}
                      margin={{ top: 5, right: 5, left: -32, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
                      <XAxis 
                        dataKey="dayName" 
                        stroke="rgba(255,255,255,0.2)" 
                        fontSize={8} 
                        tickLine={false} 
                        axisLine={false} 
                      />
                      <YAxis 
                        stroke="rgba(255,255,255,0.2)" 
                        fontSize={8} 
                        tickLine={false} 
                        axisLine={false} 
                        allowDecimals={false}
                      />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                      <ReferenceLine 
                        y={dailyGoal} 
                        stroke="#f59e0b" 
                        strokeDasharray="3 3" 
                        strokeWidth={1}
                        label={{ 
                          value: `Goal`, 
                          fill: '#f59e0b', 
                          fontSize: 7, 
                          position: 'insideRight', 
                          fontWeight: 'bold',
                          offset: 5
                        }} 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="count" 
                        stroke="#2dd4bf" 
                        strokeWidth={1.5} 
                        fillOpacity={1} 
                        fill="url(#colorCount)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>



            {/* Devotional Heatmap Block */}
            <div className="space-y-5 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between">
                <h2 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black flex items-center gap-2">
                  <Calendar size={12} className="text-brand" />
                  Activity Heatmap
                </h2>
              </div>

              {(() => {
                const weeks = [];
                const today = new Date();
                
                const getDayKey = (d: Date) => {
                  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
                };

                const getDayTotal = (dateKey: string) => {
                  const counts = dailyCounts[dateKey] || {};
                  return Object.values(counts).reduce((sum, val) => sum + (val || 0), 0);
                };

                const currentDayOfWeek = today.getDay(); 
                const daysToMonday = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;
                
                const heatmapStart = new Date(today);
                heatmapStart.setDate(today.getDate() - daysToMonday - (14 * 7));

                const columns = [];
                let pointer = new Date(heatmapStart);

                for (let w = 0; w < 15; w++) {
                  const weekDays = [];
                  for (let d = 0; d < 7; d++) {
                    const dateCopy = new Date(pointer);
                    const dateKey = getDayKey(dateCopy);
                    const totalTaps = getDayTotal(dateKey);
                    const isFuture = dateCopy > today;
                    
                    weekDays.push({
                      date: dateCopy,
                      dateKey,
                      totalTaps,
                      isFuture
                    });
                    pointer.setDate(pointer.getDate() + 1);
                  }
                  columns.push(weekDays);
                }

                return (
                  <div className="space-y-3">
                    <p className="text-[9px] text-white/45 leading-relaxed font-sans">
                      Spiritual dedication track over the past 15 weeks. More vibrant shades signify higher devotion levels.
                    </p>
                    
                    <div className="flex justify-between items-end">
                      <div className="flex gap-[3px] overflow-x-auto pb-1 scrollbar-thin select-none w-full">
                        {columns.map((week, wIdx) => (
                          <div key={wIdx} className="flex flex-col gap-[3px] shrink-0">
                            {week.map((day) => {
                              if (day.isFuture) {
                                return (
                                  <div 
                                    key={day.dateKey} 
                                    className="w-2.5 h-2.5 rounded-[2px] bg-transparent pointer-events-none" 
                                  />
                                );
                              }

                              const count = day.totalTaps;
                              let bgClass = "bg-white/[0.03] border border-white/5 hover:border-white/20";
                              let tooltipTitle = `${day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}: No activity`;

                              if (count > 0) {
                                tooltipTitle = `${day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}: ${count} taps`;
                                if (count >= dailyGoal) {
                                  bgClass = "bg-brand border border-brand/50 shadow-[0_0_8px_rgba(45,212,191,0.35)] hover:opacity-80";
                                } else if (count >= dailyGoal * 0.7) {
                                  bgClass = "bg-brand/70 border border-brand/40 hover:opacity-80";
                                } else if (count >= dailyGoal * 0.3) {
                                  bgClass = "bg-brand/45 border border-brand/20 hover:opacity-80";
                                } else {
                                  bgClass = "bg-brand/20 border border-brand/10 hover:opacity-80";
                                }
                              }

                              return (
                                <div 
                                  key={day.dateKey} 
                                  title={tooltipTitle}
                                  className={cn("w-2.5 h-2.5 rounded-[2px] cursor-pointer transition-all duration-300", bgClass)}
                                />
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[8px] font-mono text-white/30 uppercase tracking-widest bg-white/[0.02] border border-white/5 rounded-lg px-2.5 py-1.5 font-bold">
                      <span>Less</span>
                      <div className="flex gap-1 items-center">
                        <div className="w-1.5 h-1.5 rounded-[1.5px] bg-white/[0.03] border border-white/5" title="0 Taps" />
                        <div className="w-1.5 h-1.5 rounded-[1.5px] bg-brand/20 border border-brand/10" title="Low activity" />
                        <div className="w-1.5 h-1.5 rounded-[1.5px] bg-brand/45 border border-brand/20" title="Moderate activity" />
                        <div className="w-1.5 h-1.5 rounded-[1.5px] bg-brand/70 border border-brand/40" title="High activity" />
                        <div className="w-1.5 h-1.5 rounded-[1.5px] bg-brand border border-brand/50" title="Target met" />
                      </div>
                      <span>Target Met</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Achievement Badges Block */}
            <div className="space-y-5 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between">
                <h2 className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black flex items-center gap-2">
                  <Award size={12} className="text-brand" />
                  Tasbih Milestones
                </h2>
              </div>

              {/* Active Rank Status Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-white/[0.024] to-white/[0.012] border border-white/10 space-y-2">
                <span className="text-[8px] uppercase tracking-widest text-[#2dd4bf] font-black block">Your Spiritual Category</span>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-brand/10 border border-brand/35 flex items-center justify-center text-brand shrink-0">
                      <Award size={16} className="animate-pulse" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-white font-serif tracking-wide">{userCategory.name}</h4>
                      <p className="text-[8px] text-white/40 font-mono tracking-widest uppercase">{userCategory.label}</p>
                    </div>
                  </div>
                  <div className="px-2 py-0.5 bg-brand/10 text-brand text-[8px] font-black font-mono tracking-widest rounded border border-brand/20">
                    ACTIVE
                  </div>
                </div>
              </div>
              
              {(() => {
                const badges = [
                  { id: 'novice', name: 'Zikr Novice', desc: '100 single-day taps', req: 100, color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5' },
                  { id: 'devoted', name: 'Devoted Servant', desc: '500 single-day taps', req: 500, color: 'text-teal-400 border-teal-500/30 bg-teal-500/5' },
                  { id: 'master', name: 'Tasbih Master', desc: '1,000 single-day taps', req: 1000, color: 'text-amber-400 border-amber-500/30 bg-amber-500/5' },
                ];

                return (
                  <div className="space-y-2.5">
                    {badges.map(b => {
                      const unlocked = maxDailyTotal >= b.req;
                      return (
                        <div 
                          key={b.id}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-2xl border transition-all duration-300",
                            unlocked 
                              ? `${b.color} shadow-sm` 
                              : "border-white/[0.03] bg-white/[0.01] text-white/20 opacity-50"
                          )}
                        >
                          <div className={cn(
                            "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border",
                            unlocked ? "border-current bg-white/[0.03]" : "border-white/5 bg-transparent"
                          )}>
                            {unlocked ? <Trophy size={16} /> : <Award size={16} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className={cn("text-[10px] uppercase tracking-wider font-extrabold flex items-center gap-1.5", unlocked ? "text-white/90" : "text-white/35")}>
                              {b.name}
                              {unlocked && (
                                <span className="text-[7px] font-mono tracking-widest bg-emerald-500/20 text-emerald-300 border border-[#10b981]/30 px-1 py-0.2 rounded font-black max-h-4">UNLOCKED</span>
                              )}
                            </div>
                            <div className="text-[9px] font-light mt-0.5 truncate">{b.desc}</div>
                          </div>
                        </div>
                      );
                    })}
                    <div className="text-center pt-1.5">
                      <p className="text-[9px] text-white/35 font-mono">
                        Best Daily Total: <span className="text-brand font-bold">{maxDailyTotal}</span> Taps
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Breathing Exercise Guiding system */}
            <BreathingExercise />
            
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-[10px] uppercase tracking-[0.2em] text-brand font-black">Favorites</h2>
                <span className="px-2 py-0.5 bg-brand/10 text-brand text-[10px] rounded border border-brand/20 font-bold">
                  {favoritesList.length} SAVED
                </span>
              </div>
              <div className="space-y-3">
                {favoritesList.slice(0, 8).map((f, idx) => (
                  <button 
                    key={`${f.id}-${idx}`}
                    onClick={() => playSingle(f)}
                    className="w-full p-4 rounded-xl bg-white/[0.024] border border-white/[0.08] hover:border-brand/40 hover:bg-white/[0.08] hover:shadow-[0_4px_16px_rgba(0,0,0,0.1)] transition-all text-left flex items-center gap-3 group"
                  >
                    <div className="text-xs font-mono text-white/20 group-hover:text-brand transition-colors text-[10px] font-bold">{(idx + 1).toString().padStart(2, '0')}</div>
                    <div className="text-sm font-serif truncate flex-1">{f.text}</div>
                  </button>
                ))}
                {favoritesList.length === 0 && (
                  <div className="text-xs text-white/10 italic text-center py-4">No favorites yet</div>
                )}
              </div>
            </div>

            <div className="space-y-5 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#2dd4bf] font-black flex items-center gap-2">
                  <History size={12} className="text-brand animate-pulse" />
                  Recently Played
                </span>
                {history.length > 0 && (
                  <button 
                    onClick={() => setHistory([])}
                    className="text-[8px] uppercase tracking-widest text-white/30 hover:text-red-400 font-bold transition-colors cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {history.slice(0, 5).map((h, idx) => {
                  const isCurrent = h.id === currentPlayingId;
                  const isCurrentPlaying = isCurrent && !isPaused;
                  
                  return (
                    <button 
                      key={`${h.id}-sidebar-hist-${idx}`}
                      type="button"
                      onClick={() => {
                        if (isCurrent) {
                          if (isPaused) {
                            setIsPaused(false);
                            resumeAudio();
                          } else {
                            setIsPaused(true);
                            pauseAudio();
                          }
                        } else {
                          playSingle(h);
                        }
                      }}
                      className={cn(
                        "w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 group transition-all duration-300 relative overflow-hidden cursor-pointer",
                        isCurrent 
                          ? "bg-brand/10 border-brand/45 shadow-[0_4px_20px_rgba(45,212,191,0.12)] text-white" 
                          : "bg-white/[0.015] border-white/[0.06] hover:border-brand/40 hover:bg-white/[0.04] text-white/80 hover:text-white"
                      )}
                    >
                      {/* Active gradient background glow */}
                      {isCurrent && (
                        <div className="absolute inset-0 bg-gradient-to-r from-brand/5 to-transparent pointer-events-none" />
                      )}
                      
                      <div className="min-w-0 flex-1 flex items-center gap-2.5 relative z-10">
                        {/* Status Icon */}
                        {isCurrent ? (
                          <div className="flex items-center justify-center w-5 h-5 rounded-lg bg-brand/20 border border-brand/30 shrink-0">
                            {isCurrentPlaying ? (
                              <span className="flex gap-0.5 items-end h-2.5 w-2.5">
                                <span className="w-0.5 h-1 bg-brand animate-[bounce_1s_infinite_100ms]" />
                                <span className="w-0.5 h-2.5 bg-brand animate-[bounce_1s_infinite_300ms]" />
                                <span className="w-0.5 h-1.5 bg-brand animate-[bounce_1s_infinite_500ms]" />
                              </span>
                            ) : (
                              <Pause size={10} className="text-brand fill-brand" />
                            )}
                          </div>
                        ) : (
                          <div className="text-[10px] font-mono font-bold text-white/20 group-hover:text-brand/60 transition-colors w-5 h-5 flex items-center justify-center border border-white/5 rounded-lg bg-white/[0.01]">
                            {(idx + 1).toString().padStart(2, '0')}
                          </div>
                        )}
                        
                        <div className="min-w-0 flex-1">
                          <h4 className={cn(
                            "text-xs font-serif truncate transition-colors",
                            isCurrent ? "font-bold text-brand" : "group-hover:text-brand"
                          )}>
                            {h.text}
                          </h4>
                          {h.transliteration && (
                            <p className="text-[9px] text-white/40 truncate mt-0.5 font-mono">
                              {h.transliteration}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Micro-interactive Action play/pause trigger badge */}
                      <div className={cn(
                        "shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 relative z-10",
                        isCurrent 
                          ? "bg-brand text-slate-950 shadow-[0_0_12px_rgba(45,212,191,0.4)]" 
                          : "bg-white/5 text-white/40 group-hover:bg-brand group-hover:text-slate-950 group-hover:scale-110 group-hover:shadow-[0_0_12px_rgba(45,212,191,0.3)]"
                      )}>
                        {isCurrentPlaying ? (
                          <Pause size={10} fill="currentColor" />
                        ) : (
                          <Play size={10} fill="currentColor" className="translate-x-[0.5px]" />
                        )}
                      </div>
                    </button>
                  );
                })}
                {history.length === 0 && (
                  <div className="text-[10px] text-white/10 italic text-center py-6 border border-dashed border-white/5 rounded-2xl bg-white/[0.005]">
                    No history recorded
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Content Grid */}
        {isZenMode ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-transparent max-w-4xl mx-auto w-full relative z-10 overflow-y-auto">
            <div className="w-full max-w-2xl text-center space-y-8 py-10">
              {currentZikr ? (
                <div className="space-y-8">
                  {/* A giant, beautiful theological card */}
                  <div className="relative group p-10 md:p-14 rounded-[2.5rem] border border-white/10 bg-[#090f23]/40 backdrop-blur-3xl shadow-[0_24px_80px_rgba(0,0,0,0.5)] overflow-hidden transition-all duration-300 hover:border-brand/35 flex flex-col justify-between min-h-[380px] text-left">
                    {/* Ambient Background art specifically containerized if available */}
                    {currentZikr.imageBackdrop && (
                      <div className="absolute inset-0 z-0 overflow-hidden rounded-[2.5rem] pointer-events-none select-none">
                        <img 
                          src={currentZikr.imageBackdrop} 
                          alt="Ambient focus backdrop" 
                          className="w-full h-full object-cover opacity-25 group-hover:opacity-40 filter brightness-[0.4] group-hover:brightness-[0.5] contrast-[1.05] transition-all duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-slate-950/30" />
                      </div>
                    )}
                    
                    {/* Header stats & status in Zen mode */}
                    <div className="flex justify-between items-center relative z-10 w-full mb-6">
                      <span className="text-[10px] uppercase font-mono tracking-[0.3em] text-[#2dd4bf] font-bold">
                        {isPaused ? "CONTEMPLATION PAUSED" : "DEEP CONTEMPLATION • RECITING"}
                      </span>
                      <div className="flex items-center gap-2">
                        {favorites.has(currentZikr.id) && (
                          <span className="px-2.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/15 rounded-full text-[8.5px] font-bold tracking-wider font-sans uppercase">
                            Saved
                          </span>
                        )}
                        {getTodayCount(currentZikr.id) > 0 && (
                          <span className="px-2.5 py-0.5 bg-brand/10 text-brand border border-brand/15 rounded-full text-[8.5px] font-bold font-mono tracking-wider">
                            {getTodayCount(currentZikr.id)} TAPS
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Giant text representation */}
                    <div className="space-y-6 relative z-10 flex-1 flex flex-col justify-center py-6">
                      <motion.h1 
                        className="text-3xl md:text-5xl font-bold leading-normal font-serif text-white tracking-wide glow-text origin-left"
                        animate={(!isPaused && currentPlayingId === currentZikr.id) ? {
                          scale: [1, 1.03, 1],
                          textShadow: [
                            "0 0 8px rgba(255,255,255,0.1)",
                            "0 0 25px rgba(45,212,191,0.55)",
                            "0 0 8px rgba(255,255,255,0.1)"
                          ],
                          color: ["#ffffff", "#2dd4bf", "#ffffff"]
                        } : {
                          scale: 1,
                          textShadow: "0 0 8px rgba(255,255,255,0.1)",
                          color: "#ffffff"
                        }}
                        transition={(!isPaused && currentPlayingId === currentZikr.id) ? {
                          duration: Math.max(1.8, 3.2 / playbackSpeed),
                          repeat: Infinity,
                          ease: "easeInOut"
                        } : {
                          duration: 0.5
                        }}
                      >
                        {currentZikr.text}
                      </motion.h1>
                      {currentZikr.transliteration && (
                        <p className="text-lg md:text-xl text-amber-200/80 font-medium leading-relaxed italic border-t border-white/5 pt-4 max-w-xl line-clamp-2">
                          "{currentZikr.transliteration}"
                        </p>
                      )}
                      {currentZikr.translation && (
                        <p className="text-sm md:text-md text-white/50 leading-relaxed font-light font-sans max-w-2xl">
                          {currentZikr.translation}
                        </p>
                      )}
                    </div>

                    {/* Optimal playback speed recommendation widget */}
                    {(() => {
                      const suggestion = getOptimalSpeedSuggestion(currentZikr);
                      const isApplied = Math.abs(playbackSpeed - suggestion.speed) < 0.01;
                      return (
                        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2.5 relative z-10 text-left">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-1.5 text-brand font-black uppercase tracking-wider text-[9px]">
                              <Sparkles size={11} className="animate-pulse" />
                              <span>Optimal Recitation Tempo</span>
                            </div>
                            <span className="px-2 py-0.5 bg-brand/10 text-brand rounded-full text-[8.5px] font-extrabold uppercase font-sans tracking-wide">
                              {suggestion.label}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-white/50 leading-relaxed font-sans font-light">
                            {suggestion.reason} (Recommended: <strong className="text-white font-mono">{suggestion.speed}x</strong>)
                          </p>
                          {!isApplied ? (
                            <button
                              type="button"
                              onClick={() => setPlaybackSpeed(suggestion.speed)}
                              className="w-full sm:w-auto px-3.5 py-1.5 bg-brand hover:bg-brand/90 hover:scale-[1.01] active:scale-95 text-slate-950 font-black rounded-xl uppercase tracking-widest text-[8.5px] transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-brand/10"
                            >
                              <span>Apply Meditative Speed ({suggestion.speed}x)</span>
                            </button>
                          ) : (
                            <div className="text-[9px] uppercase tracking-wider font-extrabold text-[#2dd4bf] flex items-center gap-1.5 font-mono select-none">
                              <span>✓ Optimal tempo applied</span>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Interactive tasbih or bottom controls inside Zen Mode */}
                    <div className="mt-8 pt-6 border-t border-white/5 flex flex-wrap items-center justify-between gap-4 relative z-10">
                      <div className="flex items-center gap-1.5">
                        {currentZikr.tags && currentZikr.tags.map((tag, tagIdx) => (
                          <span key={`${tag}-${tagIdx}`} className={cn("px-2.5 py-0.5 rounded-full text-[8px] font-extrabold uppercase tracking-widest border font-sans pointer-events-none", getTagStyles(tag))}>
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Center Playback control & Tap Recitation */}
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => decrementDailyCount(currentZikr.id)}
                          title="Decrement counter"
                          disabled={getTodayCount(currentZikr.id) === 0}
                          className="w-8 h-8 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 text-white/50 hover:text-white flex items-center justify-center transition-all disabled:opacity-20 cursor-pointer text-[10px]"
                        >
                          -1
                        </button>
                        <button 
                          onClick={() => incrementDailyCount(currentZikr.id)}
                          className="px-6 py-3 rounded-full bg-brand hover:scale-105 active:scale-95 transition-all text-slate-950 font-black text-xs uppercase tracking-widest flex items-center gap-2 cursor-pointer shadow-lg shadow-brand/20 animate-pulse"
                        >
                          <Sparkles size={12} fill="currentColor" />
                          <span>Tap Tasbih (+1)</span>
                        </button>
                        <button 
                          onClick={() => resetDailyCount(currentZikr.id)}
                          title="Reset count to 0"
                          className="w-8 h-8 rounded-full border border-white/10 bg-white/5 hover:bg-red-500/10 hover:border-red-500/20 text-white/40 hover:text-red-400 flex items-center justify-center transition-all cursor-pointer text-[11px]"
                        >
                          ↺
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Simple playback controls */}
                  <div className="flex justify-center items-center gap-6">
                    <button
                      onClick={() => {
                        if (isPaused) {
                          resumeAudio();
                          setIsPaused(false);
                        } else {
                          pauseAudio();
                          setIsPaused(true);
                        }
                      }}
                      className="px-6 py-2.5 rounded-full border border-white/10 bg-[#090f23]/40 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2"
                    >
                      {isPaused ? <Play size={10} fill="currentColor" /> : <Pause size={10} fill="currentColor" />}
                      <span>{isPaused ? "Resume Audio" : "Pause Audio"}</span>
                    </button>

                    <button
                      onClick={() => {
                        // Play random focus card or first zikr
                        if (zikrs && zikrs.length > 0) {
                          const idx = zikrs.findIndex(z => z.id === currentZikr.id);
                          const nextIndex = (idx + 1) % zikrs.length;
                          playSingle(zikrs[nextIndex]);
                        }
                      }}
                      className="px-6 py-2.5 rounded-full border border-white/10 bg-[#090f23]/40 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2"
                    >
                      <SkipForward size={10} fill="currentColor" />
                      <span>Next Zikr</span>
                    </button>
                  </div>

                  <div className="flex justify-center items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setAutoExitZenMode(!autoExitZenMode)}
                      className={cn(
                        "px-4 py-1.5 rounded-full border text-[10px] uppercase tracking-wider font-semibold transition-all duration-300 flex items-center gap-2 cursor-pointer select-none",
                        autoExitZenMode
                          ? "bg-[#2dd4bf]/15 border-[#2dd4bf]/30 text-brand"
                          : "bg-white/5 border-white/5 text-white/40 hover:bg-white/10"
                      )}
                      title="Automatically leave Zen Mode and return to Dashboard when recitation completes"
                    >
                      <span className={cn("w-1.5 h-1.5 rounded-full", autoExitZenMode ? "bg-brand animate-pulse" : "bg-white/25")}></span>
                      <span>Auto-Exit Zen: {autoExitZenMode ? "ON" : "OFF"}</span>
                    </button>
                    
                    <button 
                      onClick={() => setIsZenMode(false)}
                      className="px-4 py-1.5 rounded-full border border-white/5 bg-white/5 hover:bg-white/15 text-white/50 hover:text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 select-none"
                    >
                      <span>Exit Zen Mode</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Zen Mode Empty state: Prompt to choose or play random */
                <div className="p-12 md:p-16 rounded-[2.5rem] border border-white/10 bg-[#090f23]/40 backdrop-blur-3xl text-center space-y-6 max-w-xl mx-auto">
                  <div className="w-16 h-16 bg-[#2dd4bf]/10 rounded-2xl flex items-center justify-center mx-auto border border-[#2dd4bf]/20 text-brand">
                    <Sparkles size={32} className="animate-spin-slow" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-2xl font-serif text-white">Enter the Silence</h2>
                    <p className="text-white/40 text-xs leading-relaxed max-w-xs mx-auto">
                      Please select a Zikr card to start your dedicated contemplation, or play a random word to begin.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 pt-3 justify-center">
                    {zikrs && zikrs.length > 0 && (
                      <button 
                        onClick={() => {
                          const randomIdx = Math.floor(Math.random() * zikrs.length);
                          playSingle(zikrs[randomIdx]);
                        }}
                        className="px-6 py-3 bg-brand text-slate-950 font-black rounded-full uppercase tracking-wider text-[10px] hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-lg shadow-brand/10"
                      >
                        Recite Random Focus Zikr
                      </button>
                    )}
                    <button 
                      onClick={() => setIsZenMode(false)}
                      className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white/60 font-bold border border-white/10 rounded-full uppercase tracking-wider text-[10px] transition-all cursor-pointer"
                    >
                      Exit Zen Mode
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <section className="flex-1 p-8 overflow-y-auto settings-scrollbar">
            {/* Header / Tabs and Cosmic Clock Row */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-8 w-full">
              {/* Segment Swapping Tabs */}
              <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5 max-w-md w-full select-none">
                <button
                  onClick={() => setActiveMainTab('recitations')}
                  className={cn(
                    "flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none",
                    activeMainTab === 'recitations'
                      ? "bg-gradient-to-r from-[#2dd4bf] to-brand text-slate-950 font-black shadow"
                      : "text-white/50 hover:text-white"
                  )}
                >
                  <Compass size={12} />
                  Recitations Grid
                </button>
                <button
                  onClick={() => setActiveMainTab('pathways')}
                  className={cn(
                    "flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none",
                    activeMainTab === 'pathways'
                      ? "bg-gradient-to-r from-[#2dd4bf] to-brand text-slate-950 font-black shadow"
                      : "text-white/50 hover:text-white"
                  )}
                >
                  <Sparkles size={12} />
                  Pathways
                </button>
                <button
                  onClick={() => setActiveMainTab('asma')}
                  className={cn(
                    "flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none",
                    activeMainTab === 'asma'
                      ? "bg-gradient-to-r from-[#2dd4bf] to-brand text-slate-950 font-black shadow"
                      : "text-white/50 hover:text-white"
                  )}
                >
                  <Sparkles size={12} className="animate-pulse" />
                  🌌 Constellations
                </button>
              </div>

              {activeMainTab === 'recitations' && (
                <>
                  {/* --- Compact Barakah Cosmic Clock --- */}
                  {(() => {
                    const windowData = getCosmicWindow(currentHour);
                    const formattedTime = new Date().toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                      second: '2-digit',
                      hour12: true
                    });
                    
                    return (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={cn(
                          "relative rounded-2xl p-2 px-4 overflow-hidden border transition-all duration-700 shadow-xl flex-1 xl:flex-initial xl:max-w-xl bg-[#090f23]/40 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-4 w-full xl:w-auto",
                          windowData.bgClass
                        )}
                      >
                        {/* Atmospheric Glow Overlay */}
                        <div className={cn(
                          "absolute -right-10 -top-10 w-40 h-40 rounded-full blur-[45px] opacity-40 mix-blend-screen pointer-events-none transition-all duration-700",
                          windowData.glowClass
                        )} />
                        <div className={cn(
                          "absolute left-0 top-0 w-full h-full bg-gradient-to-br opacity-5 pointer-events-none transition-all duration-700",
                          windowData.gradient
                        )} />

                        <div className="relative flex items-center gap-3 w-full sm:w-auto">
                          <div className={cn(
                            "p-2 rounded-xl border flex items-center justify-center transition-all duration-500 shadow-inner",
                            windowData.accentColor
                          )}>
                            {windowData.id === 'fajr' && <Sun className="w-4 h-4 animate-spin-slow text-amber-400" />}
                            {windowData.id === 'dhuha' && <Zap className="w-4 h-4 text-cyan-400" />}
                            {windowData.id === 'asr' && <Clock className="w-4 h-4 text-rose-400" />}
                            {windowData.id === 'night' && <Moon className="w-4 h-4 animate-pulse text-violet-400" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[8px] uppercase tracking-[0.15em] font-black text-white/40">
                                Active Cosmic Window
                              </span>
                              <span className={cn(
                                "px-1.5 py-0.5 rounded-full text-[8px] font-bold border",
                                windowData.accentColor
                              )}>
                                {windowData.title}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1.5 mt-0.5">
                              <h2 className="text-sm font-serif text-white tracking-tight flex items-baseline gap-1 truncate">
                                {windowData.title} 
                                <span className="text-white/20 text-[9px] font-serif italic">({windowData.arabic})</span>
                              </h2>
                            </div>
                          </div>
                        </div>

                        {/* Interactive Clock & Controls */}
                        <div className="relative flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
                          {/* Live Clock Card */}
                          <div className="bg-white/5 border border-white/5 px-3 py-1 rounded-xl text-center min-w-[100px]">
                            <span className="text-[7px] font-black uppercase tracking-widest text-white/30 block">
                              Cosmic Time
                            </span>
                            <span className="text-[11px] font-mono text-white tracking-wider font-bold">
                              {formattedTime}
                            </span>
                          </div>

                          {/* Action Options */}
                          <div className="flex items-center gap-1.5">
                            {/* Toggle Sorting */}
                            <button
                              onClick={() => setPrioritizeCosmicWindow(!prioritizeCosmicWindow)}
                              className={cn(
                                "px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest border transition-all duration-300 flex items-center justify-center gap-1 cursor-pointer select-none",
                                prioritizeCosmicWindow
                                  ? "bg-teal-500/10 border-teal-500/40 text-teal-400 shadow-[0_0_10px_rgba(20,184,166,0.1)]"
                                  : "bg-white/5 border-white/5 text-white/50 hover:bg-white/10"
                              )}
                            >
                              <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                              <span>{prioritizeCosmicWindow ? "Cosmic Sort: Active" : "Cosmic Sort: Off"}</span>
                            </button>

                            {/* Theme Preset Suggestion */}
                            {activeTheme !== windowData.themePreset && (
                              <button
                                onClick={() => {
                                  setActiveTheme(windowData.themePreset);
                                  playSoftChime();
                                }}
                                className="px-3 py-1.5 bg-brand/10 hover:bg-brand/20 border border-brand/20 hover:border-brand/40 text-brand rounded-lg text-[8px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-1 cursor-pointer select-none"
                              >
                                🎨 Adopt Theme
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })()}
                </>
              )}
            </div>

            {activeMainTab === 'recitations' && (
              <>

                {/* Horizontal Category Tag Filter Pills & Layout Selector */}
                <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] uppercase font-black tracking-[0.2em] text-white/30 mr-2 select-none">
                      Tags Filter:
                    </span>
                    {[
                      { id: 'all', label: 'All Recitations' },
                      { id: 'Morning', label: 'Morning' },
                      { id: 'Evening', label: 'Evening' },
                      { id: 'Protection', label: 'Protection' },
                      { id: 'Praise', label: 'Praise' }
                    ].map((cat) => {
                      const isActive = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          id={`filter-cat-pill-${cat.id}`}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={cn(
                            "px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 cursor-pointer border select-none",
                            isActive 
                              ? "bg-brand/10 border-brand/40 text-brand shadow-[0_0_15px_rgba(45,212,191,0.1)] scale-105" 
                              : "bg-white/5 border-white/5 text-white/40 hover:text-white hover:bg-white/10 hover:border-white/10"
                          )}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Layout Selector: Grid vs List */}
                  <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/5 self-end md:self-auto shrink-0 select-none">
                    <button
                      type="button"
                      onClick={() => { setRecitationViewMode('grid'); playSoftChime(); }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer",
                        recitationViewMode === 'grid'
                          ? "bg-gradient-to-r from-[#2dd4bf] to-brand text-slate-950 shadow font-black"
                          : "text-white/40 hover:text-white"
                      )}
                      title="Switch to Grid view"
                    >
                      <LayoutGrid size={11} />
                      <span>Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setRecitationViewMode('list'); playSoftChime(); }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer",
                        recitationViewMode === 'list'
                          ? "bg-gradient-to-r from-[#2dd4bf] to-brand text-slate-950 shadow font-black"
                          : "text-white/40 hover:text-white"
                      )}
                      title="Switch to List view"
                    >
                      <List size={11} />
                      <span>List</span>
                    </button>
                  </div>
                </div>

                <Reorder.Group 
                  axis="y" 
                  values={filteredZikrs} 
                  onReorder={(newOrder) => {
                    updateZikrOrder(newOrder);
                  }}
                  className={cn(
                    "content-start pb-20 w-full",
                    recitationViewMode === 'grid' 
                      ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6" 
                      : "flex flex-col gap-4 max-w-5xl mx-auto"
                  )}
                >
                  <AnimatePresence mode="popLayout">
                    {filteredZikrs.map((zikr, index) => (
                      <Reorder.Item 
                        key={zikr.id} 
                        value={zikr}
                        initial={{ opacity: 0, scale: 0.95, y: 15 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: -15 }}
                        layout
                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                      >
                        {recitationViewMode === 'grid' ? (
                          <ZikrCard 
                            index={index}
                            total={filteredZikrs.length}
                            zikr={zikr}
                            isFavorite={favorites.has(zikr.id)}
                            onToggleFav={() => toggleFavorite(zikr.id)}
                            onEdit={() => setModalMode({ mode: 'edit', data: zikr })}
                            onDelete={() => setDeletingZikr(zikr)}
                            isActive={currentPlayingId === zikr.id}
                            onPlay={() => playSingle(zikr, true)}
                            onDownload={() => handleDownload(zikr)}
                            onAddToQueue={() => {
                              addToQueue(zikr);
                              setShowQueue(true);
                            }}
                            isCached={cacheStats.cachedKeys.has(zikr.text)}
                            todayCount={getTodayCount(zikr.id)}
                            onIncrementCount={() => incrementDailyCount(zikr.id)}
                            onDecrementCount={() => decrementDailyCount(zikr.id)}
                            onResetCount={() => resetDailyCount(zikr.id)}
                            searchQuery={searchQuery}
                            onConverse={() => {
                              setChatZikr(zikr);
                              setIsChatOpen(true);
                            }}
                            onOpenGallery={() => setGalleryZikr(zikr)}
                            onGenerateBackdrop={() => handleGenerateBackdrop(zikr)}
                            isGeneratingBackdrop={!!isGeneratingBackdropMap[zikr.id]}
                            onSyncSingle={() => handleSyncSingle(zikr)}
                            isSyncingSingle={!!syncingSingleIds[zikr.id]}
                            onSelect={() => {
                              triggerFocusSession(zikr);
                            }}
                          />
                        ) : (
                          <ZikrListItem 
                            index={index}
                            total={filteredZikrs.length}
                            zikr={zikr}
                            isFavorite={favorites.has(zikr.id)}
                            onToggleFav={() => toggleFavorite(zikr.id)}
                            onEdit={() => setModalMode({ mode: 'edit', data: zikr })}
                            onDelete={() => setDeletingZikr(zikr)}
                            isActive={currentPlayingId === zikr.id}
                            onPlay={() => playSingle(zikr, true)}
                            onDownload={() => handleDownload(zikr)}
                            onAddToQueue={() => {
                              addToQueue(zikr);
                              setShowQueue(true);
                            }}
                            isCached={cacheStats.cachedKeys.has(zikr.text)}
                            todayCount={getTodayCount(zikr.id)}
                            onIncrementCount={() => incrementDailyCount(zikr.id)}
                            onDecrementCount={() => decrementDailyCount(zikr.id)}
                            onResetCount={() => resetDailyCount(zikr.id)}
                            searchQuery={searchQuery}
                            onConverse={() => {
                              setChatZikr(zikr);
                              setIsChatOpen(true);
                            }}
                            onOpenGallery={() => setGalleryZikr(zikr)}
                            onGenerateBackdrop={() => handleGenerateBackdrop(zikr)}
                            isGeneratingBackdrop={!!isGeneratingBackdropMap[zikr.id]}
                            onSyncSingle={() => handleSyncSingle(zikr)}
                            isSyncingSingle={!!syncingSingleIds[zikr.id]}
                            onSelect={() => {
                              triggerFocusSession(zikr);
                            }}
                          />
                        )}
                      </Reorder.Item>
                    ))}
                  </AnimatePresence>

                  {/* Add Card Placeholder */}
                  {isAdmin && (
                    <motion.button 
                      layout
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                      onClick={() => setModalMode({ mode: 'add' })}
                      className="glass p-8 rounded-2xl border-dashed border-white/10 flex flex-col items-center justify-center gap-4 text-white/20 hover:text-brand hover:border-brand/30 hover:bg-brand/5 transition-colors duration-300 group min-h-[200px]"
                    >
                      <div className="w-12 h-12 rounded-full border border-current flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Plus size={24} />
                      </div>
                      <span className="text-[10px] uppercase tracking-widest font-bold">Add Custom Word</span>
                    </motion.button>
                  )}
                </Reorder.Group>
              </>
            )}

            {activeMainTab === 'pathways' && (
              /* TAB 2: PATHWAYS DASHBOARD */
              <div className="space-y-8 text-left pb-24">
                {/* Active Pathways Block */}
                {(() => {
                  const enrolledJourneys = PREDEFINED_JOURNEYS.filter(j => !!userProgress[j.id]);
                  if (enrolledJourneys.length === 0) return null;

                  return (
                    <div className="space-y-6">
                      <h3 className="text-xs font-black uppercase tracking-[0.25em] text-[#2dd4bf] flex items-center gap-2 select-none">
                        <Activity size={14} className="animate-pulse" />
                        Active Enrolled Pathways
                      </h3>

                      <div className="grid grid-cols-1 gap-6">
                        {enrolledJourneys.map((journey) => {
                          const progress = userProgress[journey.id];
                          const isComplete = progress.completedDays.includes(journey.days.length);
                          const currentDayIdx = Math.min(progress.currentDay - 1, journey.days.length - 1);
                          const currentDayData = journey.days[currentDayIdx];
                          
                          // Check if all tasks of current day are completed
                          const isDayFinished = currentDayData.zikrs.every(task => {
                            const completedCount = progress.progress[progress.currentDay]?.[task.zikrId] || 0;
                            return completedCount >= task.target;
                          });

                          return (
                            <div 
                              key={journey.id}
                              className="p-6 rounded-3xl border border-white/15 bg-slate-900/40 relative overflow-hidden flex flex-col lg:flex-row gap-6 lg:items-start"
                            >
                              <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-brand/5 filter blur-3xl pointer-events-none" />

                              {/* Left Profile Section */}
                              <div className="flex-1 space-y-4">
                                <div className="space-y-1">
                                  <span className="text-[8px] uppercase tracking-[0.25em] font-extrabold text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full">
                                    Enrolled Pathway
                                  </span>
                                  <h4 className="text-base font-serif text-white font-semibold leading-snug">
                                    {journey.title}
                                  </h4>
                                  <p className="text-[11px] text-white/40 leading-relaxed font-sans max-w-sm">
                                    {journey.description}
                                  </p>
                                </div>

                                {/* Progress Bar */}
                                <div className="space-y-1.5 max-w-xs">
                                  <div className="flex justify-between items-center text-[9px] font-mono uppercase tracking-wider text-white/45">
                                    <span>Progress</span>
                                    <span>
                                      {isComplete ? "Completed" : `Day ${progress.currentDay} of ${journey.days.length}`}
                                    </span>
                                  </div>
                                  <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                    <div 
                                      className="bg-gradient-to-r from-[#2dd4bf] to-brand h-full rounded-full transition-all duration-500"
                                      style={{ width: `${(progress.currentDay / journey.days.length) * 100}%` }}
                                    />
                                  </div>
                                </div>

                                <div className="pt-2">
                                  <button
                                    onClick={() => leaveJourney(journey.id)}
                                    className="px-3.5 py-1.5 border border-red-500/15 hover:border-red-500/40 text-red-400 hover:bg-red-500/10 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                                  >
                                    Leave Pathway
                                  </button>
                                </div>
                              </div>

                              {/* Right Tasks Section */}
                              <div className="flex-1 bg-slate-950/60 border border-white/10 rounded-2xl p-5 space-y-4">
                                {isComplete ? (
                                  <div className="text-center py-6 space-y-3">
                                    <div className="text-2xl">🎓</div>
                                    <h5 className="text-xs font-black uppercase tracking-wider text-amber-300">Journey Graduation Achieved</h5>
                                    <p className="text-[11px] text-white/50 font-sans leading-relaxed">
                                      MashaAllah! You have successfully completed this 7-Day spiritual routine. You may reset this progress if you'd like to enroll again.
                                    </p>
                                    <button
                                      onClick={() => resetJourneyProgress(journey.id)}
                                      className="px-4 py-2 bg-amber-400 text-slate-950 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all hover:scale-105 active:scale-95 cursor-pointer"
                                    >
                                      Re-enroll / Restart
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <div className="border-b border-white/5 pb-2">
                                      <h5 className="text-[10px] font-black uppercase tracking-widest text-[#2dd4bf]">
                                        Day {progress.currentDay} Target Focus Tasks:
                                      </h5>
                                    </div>

                                    <div className="space-y-3">
                                      {currentDayData.zikrs.map((task, idx) => {
                                        const completed = progress.progress[progress.currentDay]?.[task.zikrId] || 0;
                                        const isDone = completed >= task.target;
                                        // Find matching zikr from master list
                                        const masterZikr = zikrs.find(z => z.id.toLowerCase().includes(task.zikrId.toLowerCase()) || task.zikrId.toLowerCase().includes(z.id.toLowerCase()));

                                        return (
                                          <div 
                                            key={`${task.zikrId}-${idx}`}
                                            className="flex items-center justify-between gap-4 p-3 rounded-xl bg-white/[0.02] border border-white/5"
                                          >
                                            <div className="text-left min-w-0">
                                              <span className="text-xs font-serif font-semibold text-white truncate block">
                                                {task.name}
                                              </span>
                                              <span className="text-[9px] text-white/40 block mt-0.5 truncate max-w-[200px]">
                                                {task.transliteration || task.name}
                                              </span>
                                            </div>

                                            <div className="flex items-center gap-3 shrink-0">
                                              <div className="text-right">
                                                <span className={cn(
                                                  "text-[10px] font-mono font-bold",
                                                  isDone ? "text-emerald-400" : "text-amber-300"
                                                )}>
                                                  {completed}
                                                </span>
                                                <span className="text-[10px] font-mono text-white/20">/{task.target}</span>
                                              </div>

                                              {isDone ? (
                                                <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">✓</span>
                                              ) : (
                                                <button
                                                  onClick={() => {
                                                    if (masterZikr) {
                                                      setActivePathwaySession({
                                                        journeyId: journey.id,
                                                        dayNum: progress.currentDay,
                                                        zikrId: task.zikrId
                                                      });
                                                      triggerFocusSession(masterZikr);
                                                    } else {
                                                      // Fallback in case Zikr is not found in master database
                                                      const fallbackZikr: Zikr = {
                                                        id: task.zikrId,
                                                        text: task.text,
                                                        translation: task.name,
                                                        transliteration: task.transliteration || "",
                                                        targetCount: task.target,
                                                        userId: "system",
                                                        createdAt: new Date().toISOString(),
                                                        order: 0,
                                                        tags: ["Pathways"]
                                                      };
                                                      setActivePathwaySession({
                                                        journeyId: journey.id,
                                                        dayNum: progress.currentDay,
                                                        zikrId: task.zikrId
                                                      });
                                                      triggerFocusSession(fallbackZikr);
                                                    }
                                                  }}
                                                  className="px-3 py-1 bg-brand/10 hover:bg-brand text-[#2dd4bf] hover:text-slate-950 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
                                                >
                                                  Focus
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>

                                    {/* Daily Reflection Unlocked Card */}
                                    {isDayFinished && (
                                      <motion.div 
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="bg-amber-400/[0.04] border border-amber-400/25 rounded-xl p-4 text-left space-y-3"
                                      >
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-xs">✨</span>
                                          <h6 className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                                            Day {progress.currentDay} Reflection Unlocked
                                          </h6>
                                        </div>
                                        <p className="text-[10px] text-white/80 leading-relaxed font-sans italic">
                                          "{currentDayData.reflection}"
                                        </p>
                                        <button
                                          onClick={() => {
                                            completeDay(journey.id, progress.currentDay);
                                            setActivePathwaySession(null);
                                          }}
                                          className="w-full py-2 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black rounded-lg text-[9px] uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                                        >
                                          Advance to Day {progress.currentDay + 1}
                                        </button>
                                      </motion.div>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Available Journey Grid */}
                <div className="space-y-6">
                  <h3 className="text-xs font-black uppercase tracking-[0.25em] text-white/40 flex items-center gap-2 select-none">
                    <Compass size={14} />
                    Explore Available Pathways
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {PREDEFINED_JOURNEYS.map((journey) => {
                      const isEnrolled = !!userProgress[journey.id];
                      return (
                        <div 
                          key={journey.id}
                          className={cn(
                            "p-6 rounded-3xl border text-left flex flex-col justify-between h-full relative overflow-hidden transition-all duration-300 group",
                            isEnrolled 
                              ? "bg-slate-900/30 border-[#2dd4bf]/40 shadow-lg shadow-[#2dd4bf]/5 scale-[1.01]" 
                              : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10"
                          )}
                        >
                          <div className="space-y-4">
                            <div className="flex items-start justify-between gap-4 select-none">
                              <span className="text-[8px] font-mono font-black uppercase tracking-widest text-[#2dd4bf] bg-[#2dd4bf]/10 px-2.5 py-1 rounded-full">
                                {journey.days.length}-Day Pathway
                              </span>
                              {isEnrolled && (
                                <span className="text-[8px] font-mono font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full animate-pulse">
                                  Enrolled
                                </span>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <h4 className="text-base font-serif text-white font-semibold leading-snug group-hover:text-brand transition-colors">
                                {journey.title}
                              </h4>
                              <p className="text-[11px] text-white/40 leading-relaxed font-sans">
                                {journey.description}
                              </p>
                            </div>
                          </div>

                          <div className="pt-6">
                            {isEnrolled ? (
                              <button
                                onClick={() => setActiveMainTab('pathways')}
                                className="w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer text-center block"
                              >
                                View Live Dashboard
                              </button>
                            ) : (
                              <button
                                onClick={() => enrollInJourney(journey.id)}
                                className="w-full py-2.5 bg-gradient-to-r from-[#2dd4bf] to-brand text-slate-950 hover:scale-[1.02] active:scale-[0.98] rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer text-center block"
                              >
                                Begin Pathway
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeMainTab === 'asma' && (
              <AsmaConstellationMap />
            )}
          </section>
        )}
      </main>

      {/* Footer Player */}
      <footer className="h-28 z-30 border-t border-white/10 backdrop-blur-3xl bg-[#090d22]/30 px-4 lg:px-0 flex items-center justify-between">
        {/* Left column: Aligned perfectly with Sidebar */}
        <div className="w-full lg:w-80 shrink-0 flex flex-col justify-center items-center gap-2 lg:border-r lg:border-white/10 px-4 lg:px-8">
          <div className="w-48 h-8 overflow-hidden shrink-0 shadow-[0_0_15px_rgba(45,212,191,0.05)]">
            <WaveformVisualizer 
              isPlaying={!!currentZikr} 
              isPaused={isPaused} 
            />
          </div>
          <div className="space-y-0.5 min-w-0 w-full text-center">
            <div className="text-sm font-bold font-serif truncate transition-colors text-white flex items-center justify-center gap-2">
              {!currentZikr && (
                <motion.div
                  animate={{
                    scale: [1, 1.15, 0.95, 1.2, 1, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    repeatType: "loop",
                    times: [0, 0.1, 0.2, 0.3, 0.5, 1],
                    ease: "easeInOut"
                  }}
                  className="inline-flex text-brand shrink-0"
                >
                  <Activity size={14} className="text-[#2dd4bf] filter drop-shadow-[0_0_8px_rgba(45,212,191,0.5)]" />
                </motion.div>
              )}
              <span className="truncate">{currentZikr?.text || 'Waiting for intent...'}</span>
            </div>
            <div className="text-[9px] uppercase tracking-widest text-[#2dd4bf]/80 font-bold tracking-wider truncate">
              {isPlayingAll ? 'SEQUENTIAL MODE' : currentZikr ? 'SINGLE AUDITION' : 'READY TO PLAY'}
            </div>
          </div>
        </div>

        {/* Center Controls */}
        <div className="flex-1 max-w-xl flex flex-col items-center gap-3 px-4">
          <div className="flex items-center gap-8">
            <button onClick={handleSkipPrev} className="text-white/30 hover:text-white transition-colors active:scale-90 cursor-pointer"><SkipBack size={18} /></button>
            <button 
              onClick={() => {
                if (isPlayingAll || currentZikr) {
                  const newPaused = !isPaused;
                  setIsPaused(newPaused);
                  if (newPaused) pauseAudio();
                  else resumeAudio();
                } else if (queue.length > 0) {
                  playSequential();
                }
              }}
              className="w-12 h-12 bg-white text-slate-900 rounded-full flex items-center justify-center shadow-[0_0_25px_rgba(255,255,255,0.25)] hover:shadow-[0_0_35px_rgba(45,212,191,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer"
            >
              {isPaused ? <Play size={24} fill="currentColor" /> : (currentPlayingId || isPlayingAll) ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="translate-x-0.5" />}
            </button>
            <button onClick={handleSkipNext} className="text-white/30 hover:text-white transition-colors active:scale-90 cursor-pointer"><SkipForward size={18} /></button>
          </div>
          <div className="w-full flex items-center gap-3.5 px-2">
            <span className="text-[9px] font-mono text-white/30">
              {currentIndex !== -1 ? `${(currentIndex + 1).toString().padStart(2, '0')}` : '00'}
            </span>
            <div className="flex-1 h-1 bg-white/10 rounded-full relative group cursor-pointer overflow-hidden">
              <div 
                className={cn("absolute left-0 top-0 h-full bg-brand transition-all duration-500", isPlayingAll ? "animate-loading-bar" : currentPlayingId ? "w-full" : "w-0")}
              />
            </div>
            <span className="text-[9px] font-mono text-white/30">
              {queue.length > 0 ? `${queue.length.toString().padStart(2, '0')}` : '--'}
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="w-full lg:w-80 shrink-0 flex justify-end gap-5 items-center pr-4 lg:pr-8">
           <div className="flex items-center gap-3 group">
             <button 
               onClick={() => handleVolumeChange(volume === 0 ? 0.8 : 0)} 
               className="text-white/40 hover:text-brand transition-colors cursor-pointer"
               title={volume === 0 ? "Unmute" : "Mute"}
             >
               <Volume2 size={18} className={volume === 0 ? "opacity-30" : "text-brand"} />
             </button>
             <input 
               type="range"
               min="0"
               max="1"
               step="0.05"
               value={volume}
               onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
               className="w-20 lg:w-24 accent-brand h-1 bg-white/10 rounded-lg appearance-none cursor-pointer hover:bg-white/20 transition-all"
               title={`Volume: ${Math.round(volume * 100)}%`}
             />
           </div>
           <button 
             onClick={() => {
               if (!currentZikr) {
                 if (filteredZikrs.length > 0) {
                   playSingle(filteredZikrs[0]);
                 } else if (zikrs.length > 0) {
                   playSingle(zikrs[0]);
                 }
               }
               {
                  const targetZikr = currentZikr || filteredZikrs[0] || zikrs[0];
                  if (targetZikr) {
                    triggerFocusSession(targetZikr);
                  }
                }
             }}
             className="p-2.5 px-4 rounded-xl bg-brand/10 border border-brand/20 text-brand hover:bg-brand hover:text-slate-950 transition-all flex items-center gap-2 text-[10px] font-bold font-sans uppercase tracking-widest shadow-[0_0_15px_rgba(45,212,191,0.1)] hover:shadow-[0_0_20px_rgba(45,212,191,0.25)] select-none shrink-0 cursor-pointer"
             title="Enter Immersive Recitation Focus Theatre"
           >
             <Compass size={14} className="animate-spin-slow shrink-0 text-current" />
             <span>Focus Mode</span>
           </button>
           <button 
             onClick={() => setShowHistoryTimerPanel(true)}
             className={cn(
               "p-3 rounded-xl bg-white/[0.024] border transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer",
               sleepTimer 
                 ? "border-purple-500/30 bg-purple-500/10 text-purple-300 animate-pulse hover:border-purple-400"
                 : "border-white/10 text-white/40 hover:text-white hover:border-white/20"
             )}
             title="Open History & Timer Panel"
           >
             <History size={18} />
             {sleepTimer && (
               <span className="text-[9px] font-mono font-bold leading-none">
                 {sleepTimeRemaining ? `${Math.floor(sleepTimeRemaining / 60)}m` : 'Timer'}
               </span>
             )}
           </button>
           <button 
             onClick={() => setShowKeyboardShortcuts(true)}
             className="p-3 rounded-xl bg-white/[0.024] border border-white/10 text-white/40 hover:text-brand hover:border-brand/40 hover:bg-brand/5 transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
             title="Keyboard Shortcuts Guide"
           >
             <Keyboard size={18} />
           </button>
        </div>
      </footer>

      {/* Floating Bulk-Caching Progress */}
      <AnimatePresence>
        {isSyncingAll && syncProgress && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className={cn(
              "fixed bottom-32 left-8 z-[90] p-5 rounded-2xl border shadow-2xl max-w-sm flex items-center gap-4 backdrop-blur-md transition-all duration-500",
              syncProgress.isWaiting 
                ? "border-amber-500/40 bg-slate-950/95 shadow-amber-500/10" 
                : "border-brand/20 bg-slate-950/95"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors duration-500",
              syncProgress.isWaiting ? "bg-amber-500/10 text-amber-400" : "bg-brand/10 text-brand"
            )}>
              {syncProgress.isWaiting ? (
                <WifiOff size={20} className="animate-pulse" />
              ) : (
                <Database size={20} className="animate-pulse" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-4">
                <span className={cn(
                  "text-xs font-bold transition-colors duration-500",
                  syncProgress.isWaiting ? "text-amber-400" : "text-white/90"
                )}>
                  {syncProgress.isWaiting ? "Rate Limit Safeguard" : "Caching Audio Offline..."}
                </span>
                <button 
                  onClick={() => {
                    syncCancelledRef.current = true;
                  }}
                  className="text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                  title="Pause offline syncing process"
                >
                  Cancel
                </button>
              </div>
              
              {syncProgress.isWaiting ? (
                <div className="text-[10px] font-mono text-amber-300/80 mt-1">
                  Retrying in <span className="font-bold text-amber-400 text-xs">{syncProgress.waitingTimer}s</span> (Attempt {syncProgress.attempt}/3)...
                </div>
              ) : (
                <div className="text-[10px] font-mono text-white/40 truncate mt-0.5">"{syncProgress.currentText}"</div>
              )}
              
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden mt-2 border border-white/5">
                <div 
                  className={cn(
                    "h-full transition-all duration-300",
                    syncProgress.isWaiting ? "bg-amber-400 animate-pulse" : "bg-brand"
                  )}
                  style={{ width: `${(syncProgress.current / syncProgress.total) * 100}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[8px] font-mono mt-1 text-white/30">
                <span>{((syncProgress.current / syncProgress.total) * 100).toFixed(0)}% Completed</span>
                <span>{syncProgress.current} / {syncProgress.total}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Backdrop Art Generation Progress */}
      <AnimatePresence>
        {isGeneratingAllBackdrops && backdropProgress && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className={cn(
              "fixed bottom-32 left-8 z-[90] p-5 rounded-2xl border shadow-2xl max-w-sm flex items-center gap-4 backdrop-blur-md transition-all duration-500",
              backdropProgress.isWaiting 
                ? "border-amber-500/40 bg-slate-950/95 shadow-amber-500/10" 
                : "border-purple-500/20 bg-slate-950/95"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors duration-500",
              backdropProgress.isWaiting ? "bg-amber-500/10 text-amber-400" : "bg-purple-500/10 text-purple-400"
            )}>
              {backdropProgress.isWaiting ? (
                <WifiOff size={20} className="animate-pulse" />
              ) : (
                <Sparkles size={20} className="animate-spin" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-4">
                <span className={cn(
                  "text-xs font-bold transition-colors duration-500",
                  backdropProgress.isWaiting ? "text-amber-400" : "text-white/90"
                )}>
                  {backdropProgress.isWaiting ? "Rate Limit Safeguard" : "Painting Backdrop Art..."}
                </span>
                <button 
                  onClick={() => {
                    backdropCancelledRef.current = true;
                  }}
                  className="text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                  title="Pause art generation process"
                >
                  Cancel
                </button>
              </div>
              
              {backdropProgress.isWaiting ? (
                <div className="text-[10px] font-mono text-amber-300/80 mt-1">
                  Retrying in <span className="font-bold text-amber-400 text-xs">{backdropProgress.waitingTimer}s</span> (Attempt {backdropProgress.attempt}/3)...
                </div>
              ) : (
                <div className="text-[10px] font-mono text-white/40 truncate mt-0.5">"{backdropProgress.text}"</div>
              )}
              
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden mt-2 border border-white/5">
                <div 
                  className={cn(
                    "h-full transition-all duration-300",
                    backdropProgress.isWaiting ? "bg-amber-400 animate-pulse" : "bg-purple-500"
                  )}
                  style={{ width: `${(backdropProgress.current / backdropProgress.total) * 100}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[8px] font-mono mt-1 text-white/30">
                <span>{((backdropProgress.current / backdropProgress.total) * 100).toFixed(0)}% Completed</span>
                <span>{backdropProgress.current} / {backdropProgress.total}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <ZikrModal 
        key={modalMode ? (modalMode.data?.id || 'new') : 'none'}
        isOpen={!!modalMode}
        onClose={() => setModalMode(null)}
        initialData={modalMode?.data}
        onSave={async (text, translation, transliteration, tags, targetCount) => {
          try {
            if (modalMode?.mode === 'add') {
              await addZikr(text, translation, transliteration, tags, targetCount);
            } else if (modalMode?.mode === 'edit' && modalMode.data) {
              await updateZikr(modalMode.data.id, text, translation, transliteration, tags, targetCount);
            }
          } catch (e: any) {
            console.error("Save failed:", e);
            try {
              const errData = JSON.parse(e.message);
              setErrorMessage(`Permission Denied: ${errData.operationType} on ${errData.path}`);
            } catch {
              setErrorMessage(e.message || "Failed to save changes.");
            }
          }
        }}
      />

      <ConfirmDialog 
        isOpen={!!deletingZikr}
        onClose={() => setDeletingZikr(null)}
        onConfirm={() => {
          if (deletingZikr) {
            deleteZikr(deletingZikr.id);
          }
        }}
        title="Erase Entry?"
        message={`Are you sure you want to remove "${deletingZikr?.text}"? This action cannot be undone.`}
      />

      <AiCompanionModal 
        isOpen={showAiCompanion}
        onClose={() => setShowAiCompanion(false)}
      />

      <ContemplationChat 
        isOpen={isChatOpen}
        onClose={() => {
          setIsChatOpen(false);
          setChatZikr(null);
        }}
        zikr={chatZikr}
      />

      <RecitationTheatre 
        isOpen={isTheatreOpen}
        onClose={() => {
          setIsTheatreOpen(false);
          if (currentZikr && theatreSessionCount > 0) {
            setMoodZikr(currentZikr);
            setMoodModalMode('post');
          }
        }}
        zikr={currentZikr}
        isPaused={isPaused || currentPlayingId !== currentZikr?.id}
        onTogglePlay={() => {
          if (currentPlayingId !== currentZikr?.id) {
            if (currentZikr) playSingle(currentZikr, false);
          } else {
            const newPaused = !isPaused;
            setIsPaused(newPaused);
            if (newPaused) pauseAudio();
            else resumeAudio();
          }
        }}
        onNext={handleSkipNext}
        onPrev={handleSkipPrev}
        todayCount={theatreSessionCount}
        onIncrementCount={() => {
          if (currentZikr) {
            incrementDailyCount(currentZikr.id);
            setTheatreSessionCount(prev => prev + 1);
          }
        }}
        onDecrementCount={() => {
          if (currentZikr && theatreSessionCount > 0) {
            decrementDailyCount(currentZikr.id);
            setTheatreSessionCount(prev => Math.max(0, prev - 1));
          }
        }}
        onResetCount={() => {
          if (currentZikr) {
            setTheatreSessionCount(0);
          }
        }}
        zikrs={zikrs}
        onSelectZikr={playSingle}
        isPlayingAll={isPlayingAll}
        onTogglePlayAll={playSequential}
        onUpdateTargetCount={(count) => {
          if (currentZikr) {
            useZikrStore.getState().updateZikr(
              currentZikr.id,
              currentZikr.text,
              currentZikr.translation,
              currentZikr.transliteration || '',
              currentZikr.tags || [],
              count,
              currentZikr.notes || ''
            );
          }
        }}
      />

      <SpiritualJournalDrawer 
        isOpen={showJournal} 
        onClose={() => setShowJournal(false)} 
      />

      <ConfettiCanvas 
        event={confettiEvent} 
        onComplete={() => setConfettiEvent(null)} 
      />

      {/* Keyboard Shortcuts Modal */}
      <AnimatePresence>
        {showKeyboardShortcuts && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
            {/* Backdrop blur overlay */}
            <motion.div
              key="shortcuts-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowKeyboardShortcuts(false)}
              className="absolute inset-0 bg-slate-950/85 backdrop-blur-md cursor-zoom-out"
            />

            {/* Modal Box */}
            <motion.div
              key="shortcuts-modal"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative w-full max-w-md glass border border-white/10 rounded-3xl p-6 shadow-2xl z-10 text-white space-y-6"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <Keyboard size={20} className="text-brand animate-pulse" />
                  <div>
                    <h3 className="text-md font-black tracking-widest uppercase text-white leading-none mb-1">Keyboard Shortcuts</h3>
                    <p className="text-[10px] text-white/40 tracking-wide font-sans leading-none">Power user controls for seamless focus sessions</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowKeyboardShortcuts(false)}
                  className="p-1 px-2.5 rounded-lg bg-white/5 border border-white/5 hover:border-white/10 text-white/40 hover:text-white text-xs transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 shadow-inner">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-white/90">Play / Pause</span>
                    <span className="text-[10px] text-white/40">Toggle current active card recitation or start playing</span>
                  </div>
                  <kbd className="px-3 py-1 rounded-xl bg-white/10 border border-white/10 text-[10px] font-mono text-brand font-black uppercase shadow-[0_2px_4px_rgba(0,0,0,0.4)]">Space</kbd>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 shadow-inner">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-white/90">Quick-Pause (Anywhere)</span>
                    <span className="text-[10px] text-white/40">Pause immediately anytime. Tap P normally, or Alt+P while typing.</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-sans">
                    <kbd className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/10 text-[10px] font-mono text-brand font-black uppercase shadow-[0_2px_4px_rgba(0,0,0,0.4)]">P</kbd>
                    <span className="text-white/30 font-bold">or</span>
                    <kbd className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/10 text-[9px] font-mono text-brand font-black uppercase shadow-[0_2px_4px_rgba(0,0,0,0.4)]">Alt+P</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 shadow-inner">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-white/90">Next Card</span>
                    <span className="text-[10px] text-white/40">Skip forward to next text in order or queue</span>
                  </div>
                  <div className="flex gap-2">
                    <kbd className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/10 text-[10px] font-mono text-brand font-black shadow-[0_2px_4px_rgba(0,0,0,0.4)]">↓</kbd>
                    <kbd className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/10 text-[10px] font-mono text-brand font-black shadow-[0_2px_4px_rgba(0,0,0,0.4)]">→</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 shadow-inner">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-white/90">Previous Card</span>
                    <span className="text-[10px] text-white/40">Skip back to previous text in order or queue</span>
                  </div>
                  <div className="flex gap-2">
                    <kbd className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/10 text-[10px] font-mono text-brand font-black shadow-[0_2px_4px_rgba(0,0,0,0.4)]">↑</kbd>
                    <kbd className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/10 text-[10px] font-mono text-brand font-black shadow-[0_2px_4px_rgba(0,0,0,0.4)]">←</kbd>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 shadow-inner">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-white/90">Dismiss Overlays</span>
                    <span className="text-[10px] text-white/40">Close settings panel, full-screen gallery, or other cards</span>
                  </div>
                  <kbd className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/10 text-[10px] font-mono text-white/80 font-black shadow-[0_2px_4px_rgba(0,0,0,0.4)]">Esc</kbd>
                </div>
              </div>

              <div className="border-t border-white/5 pt-4 text-center">
                <p className="text-[9px] text-brand/40 leading-relaxed font-sans uppercase tracking-wider font-extrabold">
                  Keyboard controls (except Quick-Pause with Alt+P) are disabled while typing in input fields
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Daily Goal Achieved Congratulatory Modal */}
      <AnimatePresence>
        {showGoalModal && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
            {/* Backdrop blur overlay */}
            <motion.div
              key="goal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowGoalModal(false)}
              className="absolute inset-0 bg-slate-950/85 backdrop-blur-md cursor-zoom-out"
            />

            {/* Modal Box */}
            <motion.div
              key="goal-modal"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative w-full max-w-md glass border border-amber-500/30 rounded-3xl p-6 shadow-2xl z-10 text-white space-y-6 text-center"
            >
              {/* Animated Glowing Ring background behind Trophy */}
              <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-amber-500/10 rounded-full filter blur-2xl pointer-events-none z-0" />

              <div className="flex flex-col items-center space-y-3 relative z-10">
                <div className="w-16 h-16 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                  <Trophy size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-black tracking-widest uppercase text-amber-400">Goal Achieved!</h3>
                  <p className="text-[10px] text-white/45 uppercase tracking-widest font-mono font-bold mt-1">Spiritual Milestone Met</p>
                </div>
              </div>

              <div className="space-y-4 relative z-10">
                <p className="text-xs text-white/80 leading-relaxed font-sans max-w-xs mx-auto">
                  MashaAllah! You have successfully reached your daily Tasbih target of <span className="font-mono text-amber-400 font-black">{dailyGoal} Taps</span> today. 
                </p>

                {/* Stat Summary Box */}
                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 shadow-inner space-y-3">
                  <h4 className="text-[9px] uppercase tracking-widest text-white/40 font-bold text-left">Today's Remembrance Summary</h4>
                  
                  <div className="space-y-2 max-h-[160px] overflow-y-auto settings-scrollbar">
                    {Object.entries(dailyCounts[getTodayDateKey()] || {}).map(([zikrId, count], idx) => {
                      const z = zikrs.find(item => item.id === zikrId);
                      if (!z || !count || count === 0) return null;
                      return (
                        <div key={`${zikrId}-${idx}`} className="flex justify-between items-center text-[10px] border-b border-white/[0.03] pb-1.5 last:border-0 last:pb-0">
                          <span className="text-white/70 font-sans truncate max-w-[200px] text-left">{z.text}</span>
                          <span className="font-mono font-bold text-brand">{count} recitations</span>
                        </div>
                      );
                    })}
                    
                    <div className="flex justify-between items-center text-xs pt-2 border-t border-white/10 font-bold">
                      <span className="text-amber-400 font-sans">Total Today:</span>
                      <span className="font-mono text-amber-400">{Object.values(dailyCounts[getTodayDateKey()] || {}).reduce((sum, val) => sum + (val || 0), 0)} recitations</span>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-white/50 italic font-sans max-w-xs mx-auto pt-2">
                  "Verily, in the remembrance of Allah do hearts find rest." <br/>
                  <span className="text-[8px] text-white/30 not-italic uppercase tracking-widest font-bold mt-1 block">— Surah Ar-Ra'd [13:28]</span>
                </p>
              </div>

              <div className="pt-2 relative z-10">
                <button
                  type="button"
                  id="close-goal-modal"
                  onClick={() => setShowGoalModal(false)}
                  className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black rounded-xl uppercase tracking-wider text-[10px] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-lg shadow-amber-500/10"
                >
                  Alhamdulillah
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full-Screen High-Resolution Gallery View */}
      <AnimatePresence>
        {galleryZikr && (
          <div className="fixed inset-0 z-[200] flex flex-col justify-center items-center overflow-hidden bg-slate-950/98 backdrop-blur-2xl select-none">
            {/* Ambient stylized blurred glow behind the image stage */}
            <div 
              className="absolute inset-0 bg-cover bg-center opacity-30 filter blur-3xl scale-110 pointer-events-none z-0 transition-all duration-1000"
              style={{ backgroundImage: `url(${galleryZikr.imageBackdrop})` }}
            />

            {/* Tap outside to close backdrop zone */}
            <div 
              onClick={() => setGalleryZikr(null)} 
              className="absolute inset-0 z-0 cursor-zoom-out" 
            />

            {/* Upper floating toolbar */}
            <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-20">
              <button
                onClick={() => setGalleryZikr(null)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xl backdrop-blur-md"
              >
                <X size={14} />
                <span>Exit Gallery</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    if (galleryZikr) {
                      const link = document.createElement('a');
                      link.href = galleryZikr.imageBackdrop || '';
                      link.download = `Barakah_${galleryZikr.text.replace(/\s+/g, '_')}_Art.png`;
                      link.click();
                    }
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2dd4bf]/10 hover:bg-[#2dd4bf]/20 border border-[#2dd4bf]/25 text-[#2dd4bf] hover:text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xl backdrop-blur-md"
                >
                  <Download size={14} />
                  <span>Download HD</span>
                </button>
              </div>
            </div>

            {/* Display / Stage panel */}
            <div className="relative z-10 flex items-center justify-between w-full max-w-7xl px-4 md:px-10 h-full max-h-[75vh]">
              {/* Previous Button */}
              <button
                onClick={() => {
                  const artZikrs = zikrs.filter(z => z.imageBackdrop);
                  const currentIndex = artZikrs.findIndex(z => z.id === galleryZikr.id);
                  if (currentIndex > -1) {
                    const prevIndex = (currentIndex - 1 + artZikrs.length) % artZikrs.length;
                    setGalleryZikr(artZikrs[prevIndex]);
                  }
                }}
                className="p-3.5 rounded-full bg-white/5 hover:bg-white/10 hover:text-brand border border-white/10 active:scale-95 transition-all text-white/50 cursor-pointer shadow-lg backdrop-blur-md shrink-0 focus:outline-none"
                title="Previous Artwork"
              >
                <ChevronLeft size={24} />
              </button>

              {/* Main content viewport */}
              <motion.div 
                key={galleryZikr.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="flex flex-col items-center justify-center flex-1 max-w-3xl px-4"
              >
                <div className="relative group overflow-hidden rounded-[2.5rem] border border-white/15 bg-slate-900/40 shadow-[0_32px_120px_rgba(0,0,0,0.9)] aspect-square flex items-center justify-center max-h-[50vh] md:max-h-[58vh] w-full">
                  <img 
                    src={galleryZikr.imageBackdrop} 
                    alt="Focus spiritual art backdrop context" 
                    className="w-full h-full object-cover filter contrast-[1.03] hover:scale-[1.03] transition-transform duration-700 ease-out"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/10 pointer-events-none" />
                  
                  {/* Floating instructions badge */}
                  <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/10 text-[9px] uppercase tracking-widest font-bold text-white/40 flex items-center gap-1 select-none pointer-events-none">
                    <ZoomIn size={10} className="text-[#a855f7]" />
                    <span>Hover image to zoom</span>
                  </div>
                </div>

                {/* Info and semantic descriptions below image */}
                <div className="mt-8 text-center space-y-2 max-w-xl">
                  <h2 className="text-2xl md:text-3xl font-serif font-black text-[#2dd4bf] tracking-wide glow-text">
                    {galleryZikr.text}
                  </h2>
                  {galleryZikr.transliteration && (
                    <p className="text-sm text-white/70 font-sans font-medium tracking-wide">
                      {galleryZikr.transliteration}
                    </p>
                  )}
                  <p className="text-xs text-white/40 leading-relaxed italic max-w-md mx-auto">
                    "{galleryZikr.translation}"
                  </p>
                </div>
              </motion.div>

              {/* Next Button */}
              <button
                onClick={() => {
                  const artZikrs = zikrs.filter(z => z.imageBackdrop);
                  const currentIndex = artZikrs.findIndex(z => z.id === galleryZikr.id);
                  if (currentIndex > -1) {
                    const nextIndex = (currentIndex + 1) % artZikrs.length;
                    setGalleryZikr(artZikrs[nextIndex]);
                  }
                }}
                className="p-3.5 rounded-full bg-white/5 hover:bg-white/10 hover:text-brand border border-white/10 active:scale-95 transition-all text-white/50 cursor-pointer shadow-lg backdrop-blur-md shrink-0 focus:outline-none"
                title="Next Artwork"
              >
                <ChevronRight size={24} />
              </button>
            </div>

            {/* Gallery status text at bottom */}
            <div className="absolute bottom-6 flex gap-2 z-15 bg-slate-950/60 border border-white/10 px-4 py-2 rounded-full backdrop-blur-md">
              {(() => {
                const artZikrs = zikrs.filter(z => z.imageBackdrop);
                const currentIndex = artZikrs.findIndex(z => z.id === galleryZikr.id);
                return (
                  <span className="text-[10px] uppercase font-mono tracking-widest text-[#2dd4bf] font-extrabold">
                    Zikr {currentIndex + 1} of {artZikrs.length} focus canvases
                  </span>
                );
              })()}
            </div>
          </div>
        )}
      {/* Mood Check-In Modal Flow */}
      <MoodCheckInModal
        isOpen={moodModalMode !== null}
        mode={moodModalMode || 'pre'}
        zikrId={moodZikr?.id || ''}
        zikrName={moodZikr?.text || ''}
        sessionCount={theatreSessionCount}
        onClose={() => {
          setMoodModalMode(null);
          setMoodZikr(null);
        }}
        onProceed={(selectedMood) => {
          if (moodModalMode === 'pre') {
            sessionStorage.setItem('barakah_temp_pre_mood', selectedMood);
            setMoodModalMode(null);
            // Proceed to launch the Focus Theatre now!
            if (moodZikr) {
              setSelectedTheatreZikrId(moodZikr.id);
              setTheatreSessionCount(0);
              playSingle(moodZikr);
              setIsTheatreOpen(true);
            }
          } else {
            // Post-session confirmed
            setMoodModalMode(null);
            setMoodZikr(null);
          }
        }}
      />

      {/* Floating Smart Reminder Nudge (Toast) */}
      <AnimatePresence>
        {showReminderToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 left-6 z-[250] w-full max-w-sm bg-slate-900/95 border border-[#2dd4bf]/30 p-5 rounded-2xl shadow-2xl backdrop-blur-md text-left space-y-3.5 relative"
          >
            {/* Close Cross Button */}
            <button
              onClick={() => setShowReminderToast(false)}
              className="absolute top-3.5 right-3.5 text-white/40 hover:text-white p-1 rounded-full hover:bg-white/5 transition-colors cursor-pointer"
              aria-label="Close reminder nudge"
            >
              <X size={13} />
            </button>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 flex items-center justify-center text-brand text-[#2dd4bf] shrink-0 animate-bounce-slow">
                <Sparkles size={14} />
              </div>
              <div className="space-y-1">
                <span className="text-[8px] uppercase tracking-wider text-amber-400 font-extrabold bg-amber-400/10 px-2 py-0.5 rounded">
                  Mindfulness Nudge
                </span>
                <p className="text-xs text-white/95 leading-relaxed font-sans font-medium">
                  {reminderToastMessage}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1 justify-end">
              <button
                onClick={() => setShowReminderToast(false)}
                className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/45 hover:text-white text-[9px] font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
              >
                Dismiss
              </button>
              <button
                onClick={() => {
                  setShowReminderToast(false);
                  const firstZikr = zikrs[0];
                  if (firstZikr) {
                    triggerFocusSession(firstZikr);
                  }
                }}
                className="px-3.5 py-1.5 bg-brand text-slate-950 text-[9px] font-black uppercase tracking-wider rounded-lg hover:scale-105 active:scale-95 transition-all cursor-pointer bg-gradient-to-r from-[#2dd4bf] to-brand"
              >
                🧘‍♂️ Breathe & Recite
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
