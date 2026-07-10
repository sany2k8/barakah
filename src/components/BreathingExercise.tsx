import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Wind, Sparkles } from 'lucide-react';

type BreathingState = 'idle' | 'inhale' | 'hold' | 'exhale';

export const BreathingExercise: React.FC = () => {
  const [currentState, setCurrentState] = useState<BreathingState>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [completedCycles, setCompletedCycles] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [soundType, setSoundType] = useState<'drone' | 'ocean'>('ocean');

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const stateRef = useRef<BreathingState>('idle');
  const secondsRef = useRef<number>(0);

  // Web Audio Synth references
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscNodeRef = useRef<OscillatorNode | null>(null);
  const osc2NodeRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);

  // Initialize Audio
  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }

    if (!oscNodeRef.current) {
      const ctx = audioCtxRef.current;
      
      // Main low soothing drone oscillator
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 110; // A2 note

      // Harmony oscillator for rich warm tone
      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 165; // E3 (fifth)

      // Lowpass filter to keep it deep, warm and non-harsh
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 350;

      // Master volume
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0, ctx.currentTime);

      // Connect graph: Oscs -> Filter -> Master Gain -> Output
      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start();
      osc2.start();

      oscNodeRef.current = osc;
      osc2NodeRef.current = osc2;
      gainNodeRef.current = gainNode;
      filterNodeRef.current = filter;
    }
  };

  // Adjust Synthesizer Sound in real time based on state
  const updateSynthesizerSound = (bState: BreathingState) => {
    if (!soundEnabled || !gainNodeRef.current || !audioCtxRef.current) return;

    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;
    const gain = gainNodeRef.current;
    const filter = filterNodeRef.current;
    const osc = oscNodeRef.current;
    const osc2 = osc2NodeRef.current;

    if (bState === 'idle') {
      gain.gain.linearRampToValueAtTime(0, now + 0.5);
      return;
    }

    if (bState === 'inhale') {
      // Swell volume up beautifully
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 3.8); // Peak volume near end of inhale

      if (filter && osc && osc2) {
        // Slightly raise frequency & filter cutoff for brightness as lung opens
        filter.frequency.cancelScheduledValues(now);
        filter.frequency.linearRampToValueAtTime(soundType === 'ocean' ? 450 : 280, now + 4.0);

        osc.frequency.cancelScheduledValues(now);
        osc.frequency.linearRampToValueAtTime(soundType === 'ocean' ? 120 : 110, now + 4.0);

        osc2.frequency.cancelScheduledValues(now);
        osc2.frequency.linearRampToValueAtTime(soundType === 'ocean' ? 180 : 165, now + 4.0);
      }
    } else if (bState === 'hold') {
      // Hold high pleasant steady warm volume
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 1.0);

      if (filter && osc && osc2) {
        // Soft shimmering modulation
        filter.frequency.cancelScheduledValues(now);
        filter.frequency.setValueAtTime(filter.frequency.value, now);
        filter.frequency.linearRampToValueAtTime(soundType === 'ocean' ? 380 : 260, now + 6.5);
      }
    } else if (bState === 'exhale') {
      // Swell down smoothly and deeply
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.005, now + 7.8); // fade out slowly

      if (filter && osc && osc2) {
        // Drop frequency for deep warm releasing sensation
        filter.frequency.cancelScheduledValues(now);
        filter.frequency.setValueAtTime(filter.frequency.value, now);
        filter.frequency.linearRampToValueAtTime(150, now + 8.0);

        osc.frequency.cancelScheduledValues(now);
        osc.frequency.setValueAtTime(osc.frequency.value, now);
        osc.frequency.linearRampToValueAtTime(90, now + 8.0);

        osc2.frequency.cancelScheduledValues(now);
        osc2.frequency.setValueAtTime(osc2.frequency.value, now);
        osc2.frequency.linearRampToValueAtTime(135, now + 8.0);
      }
    }
  };

  // Clean stop audio
  const stopAudio = () => {
    if (gainNodeRef.current && audioCtxRef.current) {
      const now = audioCtxRef.current.currentTime;
      gainNodeRef.current.gain.cancelScheduledValues(now);
      gainNodeRef.current.gain.linearRampToValueAtTime(0, now + 0.3);
    }
  };

  useEffect(() => {
    if (soundEnabled && currentState !== 'idle') {
      initAudio();
      updateSynthesizerSound(currentState);
    } else {
      stopAudio();
    }
  }, [soundEnabled, soundType]);

  const handleToggleSound = () => {
    if (!soundEnabled) {
      initAudio();
      setSoundEnabled(true);
    } else {
      setSoundEnabled(false);
    }
  };

  // Main Breathing State Wheel Cycle Logic
  const tick = () => {
    secondsRef.current -= 1;
    setSecondsLeft(secondsRef.current);

    if (secondsRef.current <= 0) {
      // Transition to next breathing state in the 4-7-8 loop
      let nextState: BreathingState = 'idle';
      let duration = 0;

      if (stateRef.current === 'inhale') {
        nextState = 'hold';
        duration = 7;
      } else if (stateRef.current === 'hold') {
        nextState = 'exhale';
        duration = 8;
      } else if (stateRef.current === 'exhale') {
        nextState = 'inhale';
        duration = 4;
        setCompletedCycles(prev => prev + 1);
        triggerBellTone(); // Beautiful bell chime on each completed cycle
      }

      stateRef.current = nextState;
      secondsRef.current = duration;
      setCurrentState(nextState);
      setSecondsLeft(duration);
      updateSynthesizerSound(nextState);
    }
  };

  // Tiny beautiful bell ring using FM/high pass tone
  const triggerBellTone = () => {
    if (!soundEnabled || !audioCtxRef.current) return;
    try {
      const g = audioCtxRef.current.createGain();
      const osc = audioCtxRef.current.createOscillator();
      const oscHarmonic = audioCtxRef.current.createOscillator();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, audioCtxRef.current.currentTime); // B5 high crystal bell
      
      oscHarmonic.type = 'triangle';
      oscHarmonic.frequency.setValueAtTime(1479.98, audioCtxRef.current.currentTime); // F#6 pure crystal

      g.gain.setValueAtTime(0.04, audioCtxRef.current.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtxRef.current.currentTime + 1.2);

      osc.connect(g);
      oscHarmonic.connect(g);
      g.connect(audioCtxRef.current.destination);

      osc.start();
      oscHarmonic.start();
      osc.stop(audioCtxRef.current.currentTime + 1.3);
      oscHarmonic.stop(audioCtxRef.current.currentTime + 1.3);
    } catch {}
  };

  const startExercise = () => {
    initAudio();
    stateRef.current = 'inhale';
    secondsRef.current = 4; // 4s Inhale
    setCurrentState('inhale');
    setSecondsLeft(4);
    updateSynthesizerSound('inhale');

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(tick, 1000);
  };

  const pauseExercise = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopAudio();
    setCurrentState('idle');
    stateRef.current = 'idle';
  };

  const resetExercise = () => {
    pauseExercise();
    setCompletedCycles(0);
    setSecondsLeft(0);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      // Stop warm synth on unmount
      if (oscNodeRef.current) {
        try {
          oscNodeRef.current.stop();
          osc2NodeRef.current?.stop();
        } catch {}
      }
    };
  }, []);

  // Theme support & colors
  const stateThemeMap = {
    idle: {
      color: 'text-white/40 border-white/10 bg-white/5',
      glow: 'shadow-[0_0_15px_rgba(255,255,255,0.02)]',
      label: 'Begin Peace',
      desc: 'Ground your focal attention',
      scale: 1.0,
    },
    inhale: {
      color: 'text-teal-400 border-teal-500/30 bg-teal-500/5',
      glow: 'shadow-[0_0_30px_rgba(45,212,191,0.25)]',
      label: 'Inhale...',
      desc: 'Draw in ambient light through the breath',
      scale: 1.45,
    },
    hold: {
      color: 'text-amber-400 border-amber-500/30 bg-amber-500/5',
      glow: 'shadow-[0_0_30px_rgba(245,158,11,0.25)]',
      label: 'Hold Breath',
      desc: 'Let serenity settle inside of you',
      scale: 1.45,
    },
    exhale: {
      color: 'text-purple-400 border-purple-500/30 bg-purple-500/5',
      glow: 'shadow-[0_0_30px_rgba(168,85,247,0.25)]',
      label: 'Exhale...',
      desc: 'Release all residue tension slowly',
      scale: 0.9,
    },
  };

  const curTheme = stateThemeMap[currentState];

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-white/[0.03] to-transparent p-5 shadow-[0_8px_32px_rgba(0,0,0,0.3)] select-none">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[10px] uppercase tracking-[0.2em] text-[#2dd4bf] font-black flex items-center gap-1.5">
          <Wind size={12} className="animate-pulse text-[#2dd4bf]" />
          4-7-8 Breathing Guide
        </h2>
        {completedCycles > 0 && (
          <span className="text-[8px] font-mono font-black uppercase text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20 flex items-center gap-1">
            <Sparkles size={8} /> {completedCycles} Cycles Done
          </span>
        )}
      </div>

      <div className="flex flex-col items-center py-5">
        {/* Dynamic visual breathing circle */}
        <div className="relative w-28 h-28 flex items-center justify-center">
          {/* Animated outer aura circles */}
          <AnimatePresence>
            {currentState !== 'idle' && (
              <motion.div
                key={currentState}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ 
                  opacity: [0.15, 0.45, 0.15],
                  scale: [1, curTheme.scale, 1]
                }}
                exit={{ opacity: 0 }}
                transition={{ 
                  duration: currentState === 'inhale' ? 4 : currentState === 'hold' ? 7 : 8,
                  ease: "easeInOut",
                  repeat: Infinity
                }}
                className={`absolute inset-0 rounded-full border-2 border-current pointer-events-none ${curTheme.color} opacity-20 filter blur-[3px]`}
              />
            )}
          </AnimatePresence>

          {/* Central breathing core */}
          <motion.div
            animate={{ scale: currentState === 'idle' ? 1.0 : curTheme.scale }}
            transition={{ 
              duration: currentState === 'inhale' ? 4 : currentState === 'hold' ? 7 : 8, 
              ease: "easeInOut" 
            }}
            className={`w-20 h-20 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-300 relative z-10 ${curTheme.color} ${curTheme.glow}`}
          >
            {currentState === 'idle' ? (
              <Wind size={20} className="opacity-40 animate-pulse" />
            ) : (
              <div className="text-center">
                <span className="text-2xl font-serif font-black">{secondsLeft}</span>
                <span className="text-[7px] block font-mono uppercase tracking-[0.15em] opacity-60">SEC</span>
              </div>
            )}
          </motion.div>
        </div>

        {/* Text descriptions */}
        <div className="text-center mt-4 h-11 flex flex-col justify-center">
          <p className={`text-sm font-serif font-bold transition-colors ${curTheme.color.split(' ')[0]}`}>{curTheme.label}</p>
          <p className="text-[10px] text-white/50 px-3 truncate max-w-[240px] leading-relaxed mt-0.5">{curTheme.desc}</p>
        </div>

        {/* Session Sound options & core controls */}
        <div className="w-full mt-5 space-y-3.5 border-t border-white/5 pt-4">
          <div className="flex items-center justify-between text-[10px]">
            <button
              onClick={handleToggleSound}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
                soundEnabled 
                  ? 'bg-[#2dd4bf]/15 border-[#2dd4bf]/30 text-[#2dd4bf] font-bold' 
                  : 'bg-white/5 border-white/5 text-white/40 hover:text-white'
              }`}
            >
              {soundEnabled ? <Volume2 size={11} /> : <VolumeX size={11} />}
              {soundEnabled ? 'Synth Ambient On' : 'Ambient sound off'}
            </button>

            {soundEnabled && (
              <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/10 shrink-0">
                <button
                  onClick={() => setSoundType('ocean')}
                  className={`px-2 py-0.5 rounded text-[8px] uppercase tracking-wider font-extrabold transition-all cursor-pointer ${
                    soundType === 'ocean' ? 'bg-[#2dd4bf] text-slate-950 font-black' : 'text-white/40'
                  }`}
                >
                  Wave
                </button>
                <button
                  onClick={() => setSoundType('drone')}
                  className={`px-2 py-0.5 rounded text-[8px] uppercase tracking-wider font-extrabold transition-all cursor-pointer ${
                    soundType === 'drone' ? 'bg-[#2dd4bf] text-slate-950 font-black' : 'text-white/40'
                  }`}
                >
                  Drone
                </button>
              </div>
            )}
          </div>

          <div className="flex gap-2.5">
            {currentState === 'idle' ? (
              <button
                onClick={startExercise}
                className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-teal-400 to-[#2dd4bf] text-slate-950 font-black text-[10px] tracking-wider uppercase hover:scale-[1.03] active:scale-[0.97] transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_4px_12px_rgba(45,212,191,0.2)]"
              >
                <Play size={10} fill="currentColor" />
                Start Breathing
              </button>
            ) : (
              <button
                onClick={pauseExercise}
                className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-black text-[10px] tracking-wider uppercase hover:scale-[1.03] active:scale-[0.97] transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Pause size={10} fill="currentColor" />
                Pause Cycle
              </button>
            )}

            <button
              onClick={resetExercise}
              title="Reset Cycles"
              className="p-2 rounded-xl bg-white/5 border border-white/15 hover:border-white/25 text-white/60 hover:text-white transition-all cursor-pointer"
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
