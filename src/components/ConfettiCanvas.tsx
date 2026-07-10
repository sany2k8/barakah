import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Sparkles, X } from 'lucide-react';

interface ConfettiEvent {
  id: number;
  type: 'zikr' | 'goal';
  label?: string;
  amount?: number;
}

interface ConfettiCanvasProps {
  event: ConfettiEvent | null;
  onComplete: () => void;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  color: string;
  shape: 'circle' | 'diamond' | 'moon' | 'star';
  speedX: number;
  speedY: number;
  gravity: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  fadeSpeed: number;
}

export const ConfettiCanvas: React.FC<ConfettiCanvasProps> = ({ event, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeNotification, setActiveNotification] = useState<{
    type: 'zikr' | 'goal';
    title: string;
    description: string;
  } | null>(null);

  const particlesRef = useRef<Particle[]>([]);
  const animationFrameId = useRef<number | null>(null);

  // Sound feedback on goal (optional, gentle chime)
  const playChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const playTone = (freq: number, startTime: number, duration: number, type: OscillatorType = 'sine') => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);
        
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.12, startTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      
      const now = audioCtx.currentTime;
      if (event?.type === 'goal') {
        // High, angelic spiritual chord (pentatonic major)
        playTone(523.25, now, 1.2); // C5
        playTone(659.25, now + 0.08, 1.2); // E5
        playTone(783.99, now + 0.16, 1.5, 'triangle'); // G5
        playTone(1046.50, now + 0.24, 1.8); // C6
      } else {
        // Soft single glass-like spark tone
        playTone(880, now, 0.6); // A5
        playTone(1318.51, now + 0.06, 0.9); // E6
      }
    } catch {
      // AudioContext blocked or unsupported
    }
  };

  useEffect(() => {
    if (!event) return;

    playChime();

    // Setup active text notifications
    if (event.type === 'goal') {
      setActiveNotification({
        type: 'goal',
        title: 'MUBARAK! 🎉',
        description: `Daily Tasbih Goal of ${event.amount} recitations reached!`,
      });
    } else {
      setActiveNotification({
        type: 'zikr',
        title: 'SUBHANALLAH! ✧',
        description: `Target of ${event.label || 'devotion'} completed!`,
      });
    }

    // Auto clear notification after 4.5 seconds
    const timer = setTimeout(() => {
      setActiveNotification(null);
      onComplete();
    }, 4500);

    // Initial Particle Burst
    const colors = [
      '#2dd4bf', // teal
      '#f59e0b', // gold/amber
      '#a855f7', // lavender/purple
      '#34d399', // emerald
      '#60a5fa', // soft blue
      '#f472b6'  // rose
    ];

    const shapes: ('circle' | 'diamond' | 'moon' | 'star')[] = ['circle', 'diamond', 'star', 'moon'];
    const canvas = canvasRef.current;
    if (canvas) {
      const parentWidth = canvas.parentElement?.clientWidth || window.innerWidth;
      const parentHeight = canvas.parentElement?.clientHeight || window.innerHeight;

      // Fill database of particles
      const count = event.type === 'goal' ? 140 : 80;
      const newParticles: Particle[] = [];

      for (let i = 0; i < count; i++) {
        // Exploding from 2 source locations or center
        const startFromSides = event.type === 'goal';
        let startX = parentWidth / 2;
        let startY = parentHeight * 0.75; // explode from below center
        
        let speedX = (Math.random() - 0.5) * 15;
        let speedY = -Math.random() * 18 - 5;

        if (startFromSides) {
          // Half explode from left bottom, half from right bottom
          const fromLeft = i < count / 2;
          startX = fromLeft ? parentWidth * 0.15 : parentWidth * 0.85;
          startY = parentHeight * 0.85;
          speedX = fromLeft ? Math.random() * 12 + 2 : -Math.random() * 12 - 2;
          speedY = -Math.random() * 20 - 8;
        }

        newParticles.push({
          x: startX,
          y: startY,
          size: Math.random() * 8 + (event.type === 'goal' ? 5 : 4),
          color: colors[Math.floor(Math.random() * colors.length)],
          shape: shapes[Math.floor(Math.random() * shapes.length)],
          speedX,
          speedY,
          gravity: Math.random() * 0.25 + 0.18,
          rotation: Math.random() * 360,
          rotationSpeed: (Math.random() - 0.5) * 6,
          opacity: 1,
          fadeSpeed: Math.random() * 0.008 + 0.005
        });
      }
      particlesRef.current = newParticles;
    }

    return () => clearTimeout(timer);
  }, [event]);

  // Setup Canvas resizing correctly with ResizeObserver
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      if (containerRef.current) {
        canvas.width = containerRef.current.clientWidth;
        canvas.height = containerRef.current.clientHeight;
      } else {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };

    resizeCanvas();

    const observer = new ResizeObserver(() => {
      resizeCanvas();
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    // Canvas animation loop
    const render = () => {
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      const particles = particlesRef.current;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Update positions
        p.speedY += p.gravity;
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;
        p.opacity -= p.fadeSpeed;

        // Skip rendering if faded out completely
        if (p.opacity <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;

        // Draw shape
        ctx.beginPath();
        if (p.shape === 'circle') {
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'diamond') {
          ctx.moveTo(0, -p.size);
          ctx.lineTo(p.size * 0.6, 0);
          ctx.lineTo(0, p.size);
          ctx.lineTo(-p.size * 0.6, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'moon') {
          // Draw an elegant spiritual crescent moon
          ctx.arc(0, 0, p.size, -Math.PI / 3, Math.PI / 3, false);
          ctx.arc(p.size * 0.45, 0, p.size * 0.8, Math.PI / 4, -Math.PI / 4, true);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'star') {
          // Draw a sparkling 4 or 5 pointed star
          const spikes = 4;
          const outerRadius = p.size;
          const innerRadius = p.size * 0.35;
          let rot = (Math.PI / 2) * 3;
          let x = 0;
          let y = 0;
          const step = Math.PI / spikes;

          ctx.moveTo(0, -outerRadius);
          for (let s = 0; s < spikes; s++) {
            x = Math.cos(rot) * outerRadius;
            y = Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;

            x = Math.cos(rot) * innerRadius;
            y = Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
          }
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      }

      animationFrameId.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      observer.disconnect();
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className="fixed inset-0 z-[100] pointer-events-none w-full h-full"
    >
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 w-full h-full pointer-events-none" 
      />

      {/* Elegant, high-contrast overlay celebratory milestone card */}
      <AnimatePresence>
        {activeNotification && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0, y: -20 }}
              transition={{ type: 'spring', damping: 15, stiffness: 100 }}
              className="relative p-6 px-10 rounded-[2rem] border border-amber-500/20 bg-gradient-to-b from-slate-950/95 via-slate-900/90 to-slate-950/95 text-center shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex flex-col items-center gap-3 backdrop-blur-xl max-w-sm overflow-hidden"
            >
              {/* Close Button */}
              <button
                onClick={() => {
                  setActiveNotification(null);
                  onComplete();
                }}
                className="absolute top-4 right-4 text-white/40 hover:text-white p-1 rounded-full hover:bg-white/5 transition-colors cursor-pointer z-10"
                aria-label="Close notification"
              >
                <X size={16} />
              </button>

              {/* Dynamic light glows */}
              <div className="absolute top-0 w-28 h-24 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute bottom-0 w-28 h-24 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="p-4 rounded-full border border-amber-500/25 bg-amber-500/5 text-amber-400 my-1 relative shrink-0 animate-bounce">
                {activeNotification.type === 'goal' ? (
                  <Award size={32} />
                ) : (
                  <Sparkles size={32} />
                )}
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-serif font-black tracking-widest text-[#f59e0b] leading-tight">
                  {activeNotification.title}
                </h3>
                <p className="text-xs font-sans text-white/70 leading-relaxed font-semibold max-w-xs">
                  {activeNotification.description}
                </p>
              </div>

              {activeNotification.type === 'goal' ? (
                <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#2dd4bf]/80 bg-teal-500/10 border border-teal-500/10 px-3 py-1 rounded-full font-bold mt-1">
                  DEVOTIONAL MILESTONE MET
                </span>
              ) : (
                <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#a855f7]/80 bg-purple-500/10 border border-purple-500/10 px-3 py-1 rounded-full font-bold mt-1">
                  BEAUTIFUL DEVOTION
                </span>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
