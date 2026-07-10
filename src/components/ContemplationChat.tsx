import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Sparkles, MessageSquare, Compass, Info, Heart, Eye, Maximize2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { Zikr } from '../store/useZikrStore';
import { generateAdviseResponse, ChatMessageInput } from '../lib/gemini';
import { cn } from '../lib/utils';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

interface ContemplationChatProps {
  isOpen: boolean;
  onClose: () => void;
  zikr: Zikr | null;
}

export const ContemplationChat: React.FC<ContemplationChatProps> = ({ isOpen, onClose, zikr }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isArtFullScreen, setIsArtFullScreen] = useState(false);

  // Initialize messages when Zikr card changes or chat is opened
  useEffect(() => {
    if (isOpen && zikr) {
      setMessages([
        {
          id: 'welcome',
          role: 'model',
          text: `✨ **Welcome to Contemplation with ${zikr.text}** ✨ \n\nI am your spiritual explainer and reflection companion. Let us contemplate the virtues, context, and remedies of this remembrance together.\n\nWhat would you like to explore? We can discuss its Quranic contexts, therapeutic cures for daily stress, or linguistic secrets.`,
          timestamp: new Date()
        }
      ]);
      setIsArtFullScreen(false);
    }
  }, [isOpen, zikr]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  if (!zikr) return null;

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsg: Message = {
      id: Math.random().toString(),
      role: 'user',
      text: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Map message structure to Gemini API format
      const apiHistory: ChatMessageInput[] = messages.map(m => ({
        role: m.role,
        text: m.text
      }));

      const modelReplyText = await generateAdviseResponse(
        {
          text: zikr.text,
          translation: zikr.translation,
          transliteration: zikr.transliteration
        },
        apiHistory,
        textToSend
      );

      setMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          role: 'model',
          text: modelReplyText,
          timestamp: new Date()
        }
      ]);
    } catch (err) {
      console.error('Error generating advice response:', err);
      setMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          role: 'model',
          text: "I encountered a slight disconnect, but let us keep focusing on the calmness of remembrance. Please feel free to retry your question.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const starterPrompts = [
    { label: "Hadith Virtues", phrase: "What is the primary spiritual virtue or Hadith context of this Zikr?" },
    { label: "Anxiety & Grief Remedy", phrase: "How can reciting this Zikr help me manage current stress, anxiety, or grief?" },
    { label: "Linguistic Depth", phrase: "What is the deeper root meaning of these Arabic words?" },
    { label: "Mindfulness Tip", phrase: "Can you suggest a practical mindfulness routine for practicing this daily?" }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex flex-row overflow-hidden">
          {/* Backdrop Overlay with blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-2xl z-0 cursor-zoom-out"
          />

          {/* Left Side: Artwork focus gallery (Tablet / Desktop only) */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', damping: 30, stiffness: 200 }}
            className="hidden md:flex flex-1 h-full bg-slate-950/70 flex-col relative justify-center items-center p-8 lg:p-12 overflow-hidden select-none z-10 border-r border-white/5"
          >
            {/* Overlay clickable empty space that can also close on click (excluding focus card) */}
            <div className="absolute inset-0 z-0 cursor-zoom-out" onClick={onClose} />

            {/* Backing ambient blur glow matching the artwork */}
            {zikr.imageBackdrop && (
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-30 filter blur-3xl scale-110 pointer-events-none z-0 transition-all duration-1000"
                style={{ backgroundImage: `url(${zikr.imageBackdrop})` }}
              />
            )}
            
            {/* Subtle dark gradient overlay to ensure readability */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/50 to-slate-950/95 pointer-events-none z-0" />

            {/* Top Bar inside focus view */}
            <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-20">
              <button
                type="button"
                onClick={onClose}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 text-white/70 hover:text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-lg"
              >
                <motion.span animate={{ x: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}>←</motion.span>
                <span>Close Focus View</span>
              </button>
              
              <div className="flex items-center gap-2 text-[10px] uppercase font-mono tracking-widest text-[#a855f7] bg-[#a855f7]/15 border border-[#a855f7]/30 px-3.5 py-1.5 rounded-full shadow-lg">
                <Sparkles size={10} className="animate-pulse text-[#c084fc]" />
                <span>Theological Focus Artwork</span>
              </div>
            </div>

            {/* Center Board displaying either imageBackdrop or starry generative visual */}
            <div className="relative z-10 w-full flex flex-col items-center justify-center max-w-md lg:max-w-lg">
              {zikr.imageBackdrop ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  onClick={() => setIsArtFullScreen(true)}
                  className="relative w-full aspect-square rounded-[2rem] overflow-hidden border border-white/15 bg-slate-950 shadow-[0_32px_96px_rgba(0,0,0,0.85)] group mb-6 flex items-center justify-center cursor-pointer hover:border-[#2dd4bf]/40 hover:scale-[1.01] transition-all duration-300"
                >
                  <motion.img 
                    src={zikr.imageBackdrop} 
                    alt="Contemplative focus art" 
                    className="w-full h-full object-cover filter contrast-[1.05] brightness-95"
                    animate={{ scale: [1, 1.05, 1], rotate: [0, 0.4, 0] }}
                    transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
                    referrerPolicy="no-referrer"
                  />
                  
                  {/* Hover visual cue overlay */}
                  <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-2 z-10">
                    <div className="p-3.5 rounded-full bg-brand/20 border border-brand/40 text-brand backdrop-blur-sm shadow-xl">
                      <Eye size={20} className="animate-pulse" />
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-white/95 font-sans drop-shadow-md">Click for Fullscreen Art</span>
                  </div>
                  
                  {/* Visual dark vignette */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

                  <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between bg-slate-950/80 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-lg z-15">
                    <div>
                      <h3 className="text-base font-bold font-serif text-white flex items-center gap-1.5">
                        {zikr.text}
                      </h3>
                      <p className="text-xs text-white/50 italic mt-0.5">"{zikr.translation}"</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[8px] font-mono uppercase tracking-widest font-black px-2.5 py-1 rounded-full border border-brand/35 bg-brand/10 text-brand">
                        Active Focus
                      </span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="relative w-full aspect-square rounded-[2rem] overflow-hidden border border-white/10 bg-slate-950/40 backdrop-blur-md shadow-[0_32px_96px_rgba(0,0,0,0.7)] mb-6 flex flex-col items-center justify-center p-8 text-center"
                >
                  {/* Generative ambient background design representing prayer circle */}
                  <div className="absolute w-44 h-44 rounded-full border border-dashed border-white/10 animate-spin-slow opacity-25 pointer-events-none" />
                  <div className="absolute w-32 h-32 rounded-full border border-white/5 animate-pulse opacity-15 pointer-events-none" />
                  
                  <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-4xl mb-4 text-white/20">
                    🌌
                  </div>
                  <h3 className="text-lg font-serif font-bold text-white mb-2">{zikr.text}</h3>
                  <p className="text-xs text-white/40 max-w-sm leading-relaxed mb-6">
                    You haven't generated custom focus artwork for this prayer yet. Turn this Zikr into descriptive digital focus art on your Zikr card!
                  </p>
                </motion.div>
              )}

              {/* Insightful theological details at the bottom of the focus pane */}
              <div className="text-center space-y-1 max-w-md w-full">
                <p className="text-[11px] text-white/50 font-medium leading-relaxed font-sans italic">
                  "Remembrance represents the celestial bridge where visual form guides the wandering soul into divine quietude."
                </p>
                <div className="text-[8px] font-mono text-white/30 uppercase tracking-widest block">
                  Focus on the visual representation to deepen calm
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Side: Chat Sheet Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 220 }}
            className="relative z-10 w-full md:w-[28rem] lg:w-[32rem] bg-gradient-to-b from-[#0a0f29] via-[#070b1f] to-[#040614] border-l border-white/10 flex flex-col h-full shadow-[0_0_50px_rgba(0,0,0,0.8)] shrink-0"
          >
            {/* Header Anchor */}
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-[#0e1435]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand">
                  <Compass size={20} className="animate-spin-slow" />
                </div>
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-white/50 flex items-center gap-1.5">
                    Spiritual Partner
                  </h4>
                  <p className="text-xl font-bold text-white font-serif max-w-[180px] truncate">
                    {zikr.text}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-all"
              >
                <X size={20} />
              </button>
            </div>

            {/* Context Anchor Box */}
            <div className="px-6 py-4 bg-white/[0.02] border-b border-white/5 flex flex-col gap-1.5 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#2dd4bf] font-medium">
                  <Info size={12} />
                  <span>Anchored Focus Context</span>
                </div>
                {zikr.imageBackdrop && (
                  <button
                    type="button"
                    onClick={() => setIsArtFullScreen(true)}
                    className="md:hidden flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand/10 hover:bg-brand/20 border border-brand/20 text-brand text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-sm shrink-0"
                    title="View Focus Art Fullscreen"
                  >
                    <Eye size={10} />
                    <span>View Art</span>
                  </button>
                )}
              </div>
              <p className="text-white/80 leading-relaxed italic">
                "{zikr.translation}"
              </p>
              {zikr.transliteration && (
                <p className="text-white/40 font-mono text-[10px]">
                  {zikr.transliteration}
                </p>
              )}
            </div>

            {/* Messages Scroll Layer */}
            <div
              ref={scrollRef}
              className="flex-1 p-6 overflow-y-auto space-y-6 scrollbar-thin scrollbar-thumb-white/10"
            >
              {messages.map((msg, index) => (
                <motion.div
                  key={`${msg.id}-${index}`}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={cn(
                    "flex flex-col max-w-[85%] space-y-1.5",
                    msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                  )}
                >
                  <span className="text-[9px] font-mono tracking-widest text-white/20 uppercase">
                    {msg.role === 'user' ? 'YOU' : 'NURUL PARTNER'}
                  </span>
                  
                  <div
                    className={cn(
                      "rounded-2xl p-4 text-sm leading-relaxed",
                      msg.role === 'user' 
                        ? "bg-brand/10 text-brand border border-brand/20 rounded-tr-none shadow-[0_4px_20px_rgba(45,212,191,0.05)]" 
                        : "bg-white/[0.03] text-white/90 border border-white/5 rounded-tl-none shadow-[0_4px_25px_rgba(0,0,0,0.3)]"
                    )}
                  >
                    <div className="markdown-body prose prose-invert max-w-none text-left prose-sm prose-p:leading-relaxed prose-pre:bg-black/30">
                      <Markdown>{msg.text}</Markdown>
                    </div>
                  </div>
                </motion.div>
              ))}

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-start space-y-1.5 max-w-[85%]"
                >
                  <span className="text-[9px] font-mono tracking-widest text-[#a855f7] uppercase animate-pulse">
                    COMPOSING VIRTUE...
                  </span>
                  <div className="rounded-2xl p-4 bg-white/[0.015] border border-white/5 text-white/30 rounded-tl-none flex items-center gap-3">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-[#a855f7] rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-2 h-2 bg-[#a855f7] rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-2 h-2 bg-[#a855f7] rounded-full animate-bounce" />
                    </div>
                    <span className="text-xs italic text-white/40">Nurul Partner is reflecting on classical theology...</span>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Chat Suggestions / Pill Panel (Only shown in initial state or quiet times) */}
            {messages.length <= 2 && !isLoading && (
              <div className="p-4 border-t border-white/5 bg-slate-950/20">
                <div className="text-[10px] text-white/30 font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles size={11} className="text-[#a855f7]" />
                  <span>Suggested Topics</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {starterPrompts.map((p, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSendMessage(p.phrase)}
                      className="text-left p-2.5 rounded-xl border border-white/5 bg-white/[0.01] hover:border-brand/35 hover:bg-brand/5 text-[11px] text-white/60 hover:text-brand transition-all cursor-pointer leading-tight"
                    >
                      <div className="font-semibold text-white/80 mb-0.5">{p.label}</div>
                      <div className="text-[9px] text-white/30 truncate">{p.phrase}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Form Box */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputValue);
              }}
              className="p-4 border-t border-white/10 bg-[#070b1e] flex gap-2 items-center"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={`Ask anything about "${zikr.text}"...`}
                disabled={isLoading}
                className="flex-1 bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-brand placeholder:text-white/20 transition-all disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                className={cn(
                  "w-11 h-11 rounded-xl flex items-center justify-center transition-all shrink-0",
                  inputValue.trim() && !isLoading
                    ? "bg-brand text-slate-950 hover:scale-105 active:scale-95 shadow-[0_0_15px_rgba(45,212,191,0.2)]"
                    : "bg-white/5 text-white/20 cursor-not-allowed"
                )}
              >
                <Send size={16} />
              </button>
            </form>
          </motion.div>

          {/* Full Screen High-Resolution Overlay for Focus Artwork */}
          <AnimatePresence>
            {isArtFullScreen && zikr.imageBackdrop && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[250] flex flex-col justify-center items-center overflow-hidden bg-slate-950/98 backdrop-blur-2xl p-4 sm:p-8 select-none animate-fade-in"
              >
                {/* Background ambient glow matching the artwork */}
                <div 
                  className="absolute inset-0 bg-cover bg-center opacity-30 filter blur-3xl scale-110 pointer-events-none z-0"
                  style={{ backgroundImage: `url(${zikr.imageBackdrop})` }}
                />

                {/* Click backdrop to exit */}
                <div 
                  className="absolute inset-0 z-0 cursor-zoom-out" 
                  onClick={() => setIsArtFullScreen(false)} 
                />

                {/* Floating Top Header */}
                <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-10">
                  <button
                    type="button"
                    onClick={() => setIsArtFullScreen(false)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 text-white/70 hover:text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-lg backdrop-blur-md"
                  >
                    <X size={14} />
                    <span>Exit Fullscreen</span>
                  </button>

                  <div className="flex items-center gap-2 text-[10px] uppercase font-mono tracking-widest text-[#2dd4bf] bg-[#2dd4bf]/10 border border-[#2dd4bf]/20 px-3.5 py-1.5 rounded-full shadow-lg backdrop-blur-md">
                    <Sparkles size={10} className="animate-pulse" />
                    <span>Divine Focus Canvas</span>
                  </div>
                </div>

                {/* Main Image Stage */}
                <motion.div 
                  initial={{ scale: 0.95, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 15 }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  className="relative z-10 w-full max-w-3xl aspect-square md:max-h-[70vh] rounded-[2.5rem] overflow-hidden border border-white/10 bg-slate-900 shadow-[0_32px_120px_rgba(0,0,0,0.95)] flex items-center justify-center"
                >
                  <img 
                    src={zikr.imageBackdrop} 
                    alt="Focus spiritual art backdrop context" 
                    className="w-full h-full object-cover filter contrast-[1.02] hover:scale-[1.02] transition-transform duration-700 ease-out"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/10 pointer-events-none" />
                  
                  {/* Floating instructions badge */}
                  <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/10 text-[9px] uppercase tracking-widest font-bold text-white/40 flex items-center gap-1 select-none pointer-events-none">
                    <Eye size={10} className="text-[#2dd4bf]" />
                    <span>Viewing Fullscreen</span>
                  </div>
                </motion.div>

                {/* Title & translation under the image */}
                <div className="relative z-10 mt-8 text-center space-y-2 max-w-xl">
                  <h2 className="text-2xl md:text-3xl font-serif font-black text-[#2dd4bf] tracking-wide glow-text">
                    {zikr.text}
                  </h2>
                  {zikr.transliteration && (
                    <p className="text-sm text-white/75 font-sans font-medium tracking-wide">
                      {zikr.transliteration}
                    </p>
                  )}
                  <p className="text-xs text-white/40 leading-relaxed italic max-w-md mx-auto">
                    "{zikr.translation}"
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </AnimatePresence>
  );
};
