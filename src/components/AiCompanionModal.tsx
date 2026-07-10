import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  X, 
  Volume2, 
  Save, 
  Copy, 
  Check, 
  Compass, 
  RefreshCw, 
  AlertCircle,
  TrendingUp,
  Heart,
  Smile,
  Zap,
  HelpCircle,
  Globe
} from 'lucide-react';
import { generateCustomDua, translateDua, GeneratedDua, generateTTS, playAudio, stopCurrentAudio } from '../lib/gemini';
import { useZikrStore } from '../store/useZikrStore';
import { cn } from '../lib/utils';

interface AiCompanionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESETS = [
  { 
    id: 'anxiety', 
    label: 'Anxiety & Relief', 
    icon: Sparkles, 
    color: 'from-amber-400 to-orange-500', 
    prompt: 'I am feeling overwhelmed and anxious about the future. Please provide a comforting Zikr/Dua for peace of mind.' 
  },
  { 
    id: 'gratitude', 
    label: 'Gratitude & Praise', 
    icon: Smile, 
    color: 'from-emerald-400 to-teal-500', 
    prompt: 'I feel deeply grateful for the blessings in my life. Give me a beautiful Dua of praise and appreciation to the Creator.' 
  },
  { 
    id: 'guidance', 
    label: 'Desire for Guidance', 
    icon: Compass, 
    color: 'from-blue-400 to-indigo-500', 
    prompt: 'I am facing a difficult decision and seek clarity and guidance (Istikhara vibe). Give me a Dua for wisdom and firm steps.' 
  },
  { 
    id: 'forgiveness', 
    label: 'Forgiveness (Istighfar)', 
    icon: Heart, 
    color: 'from-pink-400 to-rose-500', 
    prompt: 'I am seeking sincere repentance and forgiveness for my shortcomings. Give me a powerful, heartfelt Istighfar Dua.' 
  },
  { 
    id: 'protection', 
    label: 'Health & Protection', 
    icon: Zap, 
    color: 'from-purple-400 to-violet-500', 
    prompt: 'Please provide a protective Dua/Zikr for physical/mental healing, shifa, and general protection from negativity.' 
  }
];

const LOADING_STEPS = [
  "Awakening spiritual consensus...",
  "Searching Quranic & Prophetic Hadith treasures...",
  "Calibrating phonetic vowel structures...",
  "Embodying tranquil reflections..."
];

const LANGUAGES = [
  { code: 'bn', name: 'Bengali (বাংলা)' },
  { code: 'en', name: 'English' },
  { code: 'ar', name: 'Arabic (العربية)' },
  { code: 'ur', name: 'Urdu (اردو)' },
  { code: 'tr', name: 'Turkish (Türkçe)' },
  { code: 'ms', name: 'Malay (Bahasa Melayu)' },
  { code: 'es', name: 'Spanish (Español)' },
  { code: 'fr', name: 'French (Français)' }
];

export const AiCompanionModal: React.FC<AiCompanionModalProps> = ({ isOpen, onClose }) => {
  const [customPrompt, setCustomPrompt] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const [result, setResult] = useState<GeneratedDua | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  
  const [isPlayingTts, setIsPlayingTts] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);

  // Translation and overwrite states
  const [isTranslating, setIsTranslating] = useState(false);
  const [targetLanguage, setTargetLanguage] = useState('en');
  const [selectedOverwriteId, setSelectedOverwriteId] = useState<string>('');
  const [overwriteSuccess, setOverwriteSuccess] = useState<string | null>(null);

  const { zikrs, addZikr, updateZikr } = useZikrStore();

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      setLoadingStepIndex(0);
      interval = setInterval(() => {
        setLoadingStepIndex(prev => (prev + 1) % LOADING_STEPS.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [loading]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset: typeof PRESETS[0]) => {
    setSelectedPresetId(preset.id);
    setCustomPrompt(preset.prompt);
  };

  const handleGenerate = async () => {
    const finalPrompt = customPrompt.trim();
    if (!finalPrompt) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setSaved(false);
    setCopied(false);
    stopCurrentAudio();
    setIsPlayingTts(false);
    setTargetLanguage('en');
    setSelectedOverwriteId('');
    setOverwriteSuccess(null);

    try {
      const generated = await generateCustomDua(finalPrompt);
      if (generated) {
        setResult(generated);
      } else {
        setError("Unable to compose a Dua for this prompt. Please try reformulating your feelings.");
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message || "Something went wrong while connecting with Gemini. Please check your network and API keys.");
    } finally {
      setLoading(false);
    }
  };

  const handleTranslate = async (langCode: string) => {
    if (!result || isTranslating) return;
    setTargetLanguage(langCode);
    setIsTranslating(true);
    setError(null);
    setOverwriteSuccess(null);
    stopCurrentAudio();
    setIsPlayingTts(false);

    try {
      const selectedLangName = LANGUAGES.find(l => l.code === langCode)?.name || langCode;
      const translated = await translateDua(result, selectedLangName);
      if (translated) {
        setResult(translated);
        setSaved(false); // Enable saving/overwriting this newly translated version!
      } else {
        setError(`Unable to translate to ${selectedLangName}. Please try again.`);
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message || "Translation failed. Check database and API keys.");
    } finally {
      setIsTranslating(false);
    }
  };

  const handleOverwriteExisting = async () => {
    if (!result || !selectedOverwriteId) return;
    setOverwriteSuccess(null);
    setError(null);
    try {
      await updateZikr(
        selectedOverwriteId,
        result.arabic, 
        result.translation, 
        result.transliteration,
        result.suggestedTags
      );
      setOverwriteSuccess("Successfully updated the existing Dua card!");
      setSaved(true);
      setTimeout(() => setOverwriteSuccess(null), 4000);
    } catch (e: any) {
      console.error(e);
      setError("Failed to overwrite the selected card: " + (e.message || "Unknown error"));
    }
  };

  const handleHearAudio = async () => {
    if (!result || isPlayingTts || ttsLoading) {
      stopCurrentAudio();
      setIsPlayingTts(false);
      return;
    }

    setTtsLoading(true);
    try {
      let audioBase64 = null;
      try {
        // Use result.transliteration for English prebuilt voice phonetic reading
        audioBase64 = await generateTTS(result.transliteration, 'Charon', 0.9);
      } catch (ttsErr) {
        console.warn("Gemini TTS failed in AiCompanionModal, trying fallback to browser speech:", ttsErr);
      }

      setTtsLoading(false);
      if (audioBase64) {
        setIsPlayingTts(true);
        await playAudio(audioBase64, 0.9);
        setIsPlayingTts(false);
      } else {
        // Fallback to browser speech synthesis
        setIsPlayingTts(true);
        const utterance = new SpeechSynthesisUtterance(result.transliteration);
        utterance.rate = 0.9;
        
        if (window.speechSynthesis) {
          const voices = window.speechSynthesis.getVoices();
          const preferred = voices.find(v => (v.name.includes('Male') || v.name.includes('David') || v.name.includes('James') || v.name.includes('Guy')) && (v.name.includes('Google') || v.name.includes('Natural'))) 
                         || voices.find(v => v.name.includes('Male') || v.name.includes('David') || v.name.includes('James'));
          if (preferred) {
            utterance.voice = preferred;
          }
        }
        
        await new Promise<void>((resolve) => {
          utterance.onend = () => resolve();
          utterance.onerror = () => resolve();
          window.speechSynthesis.speak(utterance);
        });
        setIsPlayingTts(false);
      }
    } catch (e: any) {
      console.warn("TTS fail:", e);
      setTtsLoading(false);
      setIsPlayingTts(false);
      setError("AI audio generation failed. Please try again.");
    }
  };

  const handleSaveToMyList = async () => {
    if (!result || saved) return;
    try {
      await addZikr(
        result.arabic, 
        result.translation, 
        result.transliteration,
        result.suggestedTags
      );
      setSaved(true);
      setOverwriteSuccess("Successfully saved as a new card!");
      setTimeout(() => setOverwriteSuccess(null), 4000);
    } catch (e) {
      console.error(e);
      setError("Failed to save Dua into your personal collection.");
    }
  };

  const handleCopyToClipboard = () => {
    if (!result) return;
    const shareText = `✨ Guided AI Prayer ✨\n\n🕋 Arabic:\n${result.arabic}\n\n📖 Phonetic Guide:\n${result.transliteration}\n\n🕊️ Translation:\n${result.translation}\n\n🕌 Reflection:\n${result.reflection}`;
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setResult(null);
    setCustomPrompt('');
    setSelectedPresetId(null);
    setError(null);
    setSaved(false);
    setCopied(false);
    stopCurrentAudio();
    setIsPlayingTts(false);
    setTargetLanguage('en');
    setSelectedOverwriteId('');
    setOverwriteSuccess(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/20 backdrop-blur-xl">
      {/* Outer Card Cover */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="relative w-full max-w-2xl glass border border-white/15 rounded-[2rem] shadow-[0_32px_96px_-16px_rgba(0,0,0,0.85)] hover:border-brand/30 transition-all duration-300 overflow-hidden"
      >
        {/* Ambient meshes behind modal */}
        <div className="absolute inset-0 -z-10 pointer-events-none opacity-25">
          <div className="absolute top-0 right-1/4 w-80 h-80 rounded-full bg-brand/35 filter blur-[90px] animate-pulse" />
          <div className="absolute bottom-0 left-1/4 w-80 h-80 rounded-full bg-indigo-500/25 filter blur-[90px]" />
        </div>

        {/* Seamless Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-white/10 bg-transparent">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-brand to-cyan-500 rounded-xl flex items-center justify-center text-slate-900 font-bold shadow-md shadow-brand/10">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="text-lg font-bold font-serif text-white tracking-tight">AI Spiritual Companion</h2>
              <p className="text-[10px] uppercase tracking-widest text-[#2dd4bf] font-bold font-sans">Option #1: Personalized Supplication</p>
            </div>
          </div>
          <button 
            onClick={() => {
              stopCurrentAudio();
              onClose();
            }} 
            className="p-2 rounded-full bg-white/5 border border-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-8 max-h-[75vh] overflow-y-auto custom-scrollbar space-y-6">
          {error && (
            <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400">
              <AlertCircle size={18} className="shrink-0" />
              <p className="text-xs font-semibold">{error}</p>
            </div>
          )}

          {!loading && !result ? (
            <>
              {/* Preset selection cards */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase font-bold tracking-widest text-white/30 font-sans block mb-1">
                  How are you feeling right now?
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset)}
                      className={cn(
                        "relative p-4 rounded-2xl border text-left flex flex-col justify-between h-24 transition-all duration-300 group overflow-hidden cursor-pointer",
                        selectedPresetId === preset.id 
                          ? "bg-white/5 border-emerald-500 shadow-[0_0_15px_rgba(45,212,191,0.15)] text-white" 
                          : "bg-white/[0.024] border-white/5 hover:border-white/10 text-white/60 hover:text-white"
                      )}
                    >
                      <span className={`absolute -right-4 -bottom-4 w-12 h-12 rounded-full bg-gradient-to-tr ${preset.color} opacity-10 filter blur-md group-hover:scale-150 transition-all`} />
                      <preset.icon size={16} className={cn("transition-transform group-hover:scale-110", selectedPresetId === preset.id ? "text-[#2dd4bf]" : "text-white/40")} />
                      <span className="text-xs font-bold leading-normal">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Free Text Input field */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-white/30 font-sans block">
                  Describe your specific situation or prayers:
                </label>
                <div className="relative">
                  <textarea
                    rows={4}
                    value={customPrompt}
                    onChange={(e) => {
                      setCustomPrompt(e.target.value);
                      setSelectedPresetId(null);
                    }}
                    placeholder="E.g., I have a difficult exam tomorrow, please compose a Dua of confidence and tranquility. Or type completely custom words..."
                    className="w-full bg-white/[0.024] border border-white/5 hover:border-white/10 focus:border-brand/40 focus:bg-white/5 rounded-2xl px-5 py-4 text-sm text-white/90 placeholder:text-white/25 outline-none transition-all resize-none font-sans"
                  />
                  <div className="absolute right-4 bottom-4 flex items-center gap-1.5 text-[9px] font-bold text-white/20">
                    <Sparkles size={10} className="text-[#2dd4bf]" />
                    <span>Powered by Gemini 3.5</span>
                  </div>
                </div>
              </div>

              {/* Generation Button */}
              <div className="flex justify-end pt-2">
                <button
                  onClick={handleGenerate}
                  disabled={!customPrompt.trim()}
                  className={cn(
                    "px-8 py-4 rounded-full font-bold text-xs uppercase tracking-widest transition-all duration-300 cursor-pointer flex items-center gap-2",
                    customPrompt.trim() 
                      ? "bg-white text-slate-950 hover:bg-[#2dd4bf] hover:shadow-[0_0_20px_rgba(45,212,191,0.3)] hover:scale-[1.02]" 
                      : "bg-white/5 border border-white/5 text-white/20 cursor-not-allowed"
                  )}
                >
                  <Sparkles size={14} className="animate-spin-slow" />
                  Compose Dua
                </button>
              </div>
            </>
          ) : loading ? (
            /* Ethereal loading state */
            <div className="py-16 md:py-24 flex flex-col items-center justify-center space-y-6 text-center">
              <div className="relative w-24 h-24">
                <div className="absolute inset-0 rounded-full border border-brand/10 border-t-brand animate-spin" />
                <div className="absolute inset-2 rounded-full border border-indigo-500/10 border-b-indigo-400 animate-spin-reverse" />
                <div className="absolute inset-4 rounded-full bg-slate-900 flex items-center justify-center border border-white/5">
                  <Sparkles className="text-brand animate-pulse" size={24} />
                </div>
              </div>
              <div className="space-y-2">
                <AnimatePresence mode="wait">
                  <motion.h3 
                    key={loadingStepIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4 }}
                    className="text-sm font-medium text-white/80 font-serif italic tracking-wide"
                  >
                    "{LOADING_STEPS[loadingStepIndex]}"
                  </motion.h3>
                </AnimatePresence>
                <p className="text-[10px] uppercase font-bold tracking-widest text-white/25">
                  Synthesizing with pristine linguistic algorithms
                </p>
              </div>
            </div>
          ) : (
            /* Dua Display Result Workspace */
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Ethereal Slate Container */}
              <div className="relative p-7 rounded-[2rem] bg-white/[0.015] border border-white/5 space-y-5 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-brand/2 to-indigo-500/2 pointer-events-none" />
                
                {/* Spiritual Category Tags */}
                <div className="flex flex-wrap gap-1.5 z-10 relative">
                  {result?.suggestedTags.map((tag, tagIdx) => (
                    <span 
                      key={`${tag}-${tagIdx}`} 
                      className={cn(
                        "px-2.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border font-sans",
                        tag === "Morning" ? "bg-amber-500/10 text-amber-400/95 border-amber-500/15" :
                        tag === "Evening" ? "bg-indigo-500/10 text-indigo-400/95 border-indigo-500/15" :
                        "bg-[#2dd4bf]/10 text-[#2dd4bf]/95 border-[#2dd4bf]/15"
                      )}
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Arabic Content */}
                <div className="text-center py-4 z-10 relative">
                  <p className="text-4xl leading-[1.75] font-serif font-bold text-center text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/90 drop-shadow-[0_2px_10px_rgba(255,255,255,0.05)] select-all" dir="rtl">
                    {result?.arabic}
                  </p>
                </div>

                {/* Pronunciation Transliteration */}
                <div className="pt-2 border-t border-white/5 space-y-1.5 z-10 relative text-center">
                  <span className="text-[9px] uppercase tracking-widest font-black text-[#2dd4bf]">Phonetic Guide</span>
                  <p className="text-sm italic font-light text-slate-300 font-sans tracking-wide">
                    {result?.transliteration}
                  </p>
                </div>

                {/* Translation */}
                <div className="pt-4 border-t border-white/5 space-y-1.5 z-10 relative text-center">
                  <span className="text-[9px] uppercase tracking-widest font-black text-rose-400/90">Spiritual Translation</span>
                  <p className="text-sm font-sans text-slate-400 leading-normal max-w-lg mx-auto font-light">
                    {result?.translation}
                  </p>
                </div>

                {/* Reflection/Tafsir block */}
                <div className="mt-4 p-4 rounded-xl bg-[#2dd4bf]/5 border border-[#2dd4bf]/10 text-xs text-slate-300/90 font-sans italic z-10 relative flex gap-3">
                  <Compass size={14} className="text-[#2dd4bf] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Guided Wisdom:</strong> {result?.reflection}
                  </p>
                </div>

                {/* Dynamic Language translation tool */}
                <div className="pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 z-10 relative">
                  <div className="flex items-center gap-1.5">
                    <Globe size={13} className="text-[#2dd4bf]" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#2dd4bf]">Translate & Transliterate</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={targetLanguage}
                      onChange={(e) => handleTranslate(e.target.value)}
                      disabled={isTranslating}
                      className="bg-[#0b0f19] border border-white/10 hover:border-[#2dd4bf]/40 text-xs text-white/90 rounded-lg px-2.5 py-1 outline-none font-sans cursor-pointer transition-all focus:border-[#2dd4bf]/50 focus:ring-1 focus:ring-[#2dd4bf]/30"
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.name}
                        </option>
                      ))}
                     </select>
                     {isTranslating && (
                       <RefreshCw size={12} className="text-[#2dd4bf] animate-spin shrink-0" />
                     )}
                   </div>
                 </div>

                 {/* Overwrite Existing Card Panel */}
                 <div className="pt-4 border-t border-white/5 space-y-3 z-10 relative">
                   <div className="flex items-center justify-between">
                     <div className="flex items-center gap-2">
                       <Save size={13} className="text-amber-400" />
                       <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">Save Over / Overwrite Existing Card</span>
                     </div>
                     <span className="text-[9px] text-white/40 lowercase italic">direct update</span>
                   </div>

                   {overwriteSuccess && (
                     <div className="p-2 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-[10px] font-bold text-emerald-400 flex items-center gap-2">
                       <Check size={12} className="shrink-0" />
                       <span>{overwriteSuccess}</span>
                     </div>
                   )}

                   <div className="flex flex-wrap items-center gap-2">
                     <select
                       value={selectedOverwriteId}
                       onChange={(e) => setSelectedOverwriteId(e.target.value)}
                       className="flex-1 min-w-[150px] bg-[#0b0f19] border border-white/10 hover:border-amber-400/30 text-xs text-white/90 rounded-xl px-2.5 py-2 outline-none font-sans cursor-pointer transition-colors"
                     >
                       <option value="" className="">-- Select Existing Card to Replace --</option>
                       {zikrs.map((z, idx) => (
                         <option key={`${z.id}-${idx}`} value={z.id} className="">
                           {z.text.slice(0, 32)}... ({z.translation.slice(0, 32)}...)
                         </option>
                       ))}
                     </select>
                     
                     <button
                       onClick={handleOverwriteExisting}
                       disabled={!selectedOverwriteId || isTranslating}
                       className={cn(
                         "px-4 py-2 rounded-xl text-[9px] font-bold uppercase tracking-widest overflow-hidden transition-all flex items-center gap-1.5 cursor-pointer border border-transparent",
                         selectedOverwriteId && !isTranslating
                           ? "bg-amber-400 text-slate-950 hover:bg-amber-300 hover:shadow-[0_0_15px_rgba(245,158,11,0.25)] hover:scale-102 active:scale-95"
                           : "bg-white/5 border-white/5 text-white/20 cursor-not-allowed"
                       )}
                     >
                       <Save size={11} />
                       Overwrite
                     </button>
                   </div>
                 </div>
              </div>

              {/* Action Operations toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/5">
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-widest text-white/40 hover:text-white transition-colors py-2 cursor-pointer"
                >
                  <RefreshCw size={12} />
                  New Blessing
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleHearAudio}
                    disabled={ttsLoading}
                    className={cn(
                      "px-5 py-3.5 rounded-full text-xs font-bold transition-all relative flex items-center gap-2 cursor-pointer border",
                      isPlayingTts 
                        ? "bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/15" 
                        : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 text-white"
                    )}
                  >
                    {ttsLoading ? (
                      <>
                        <Volume2 size={13} className="animate-bounce" />
                        <span>Generating Voice...</span>
                      </>
                    ) : isPlayingTts ? (
                      <>
                        <Volume2 size={13} className="animate-pulse text-red-400" />
                        <span>Mute Pronunciation</span>
                      </>
                    ) : (
                      <>
                        <Volume2 size={13} className="text-[#2dd4bf]" />
                        <span>Listen Aloud (AI)</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleCopyToClipboard}
                    className="p-3.5 rounded-full bg-white/5 border border-white/10 text-white hover:text-brand hover:border-brand/40 hover:bg-white/10 transition-all flex items-center justify-center cursor-pointer"
                    title="Copy formatted Supplication"
                  >
                    {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  </button>

                  <button
                    onClick={handleSaveToMyList}
                    disabled={saved}
                    className={cn(
                      "px-6 py-3.5 rounded-full text-xs font-black uppercase tracking-widest shadow-lg transition-all flex items-center gap-2 cursor-pointer",
                      saved 
                        ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
                        : "bg-white border border-white text-slate-900 hover:bg-[#2dd4bf] hover:border-[#2dd4bf] hover:shadow-[0_0_20px_rgba(45,212,191,0.25)] hover:scale-105 active:scale-95"
                    )}
                  >
                    {saved ? (
                      <>
                        <Check size={13} />
                        <span>Saved to My Zikrs</span>
                      </>
                    ) : (
                      <>
                        <Save size={13} />
                        <span>Add to My Zikrs</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
