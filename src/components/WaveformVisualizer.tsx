import React, { useEffect, useRef } from 'react';
import { currentAnalyser } from '../lib/gemini';

interface WaveformVisualizerProps {
  isPlaying: boolean;
  isPaused: boolean;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({ isPlaying, isPaused }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const phaseRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateDprScaling = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform
      ctx.scale(dpr, dpr);
    };

    updateDprScaling();

    const analyser = currentAnalyser;
    const bufferLength = analyser ? analyser.frequencyBinCount : 32;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.clearRect(0, 0, width, height);

      const active = isPlaying && !isPaused;

      if (active && currentAnalyser) {
        try {
          currentAnalyser.getByteTimeDomainData(dataArray);
        } catch (e) {
          // Fallback if read fails
        }

        ctx.beginPath();
        ctx.lineWidth = 2.0;
        
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, '#2dd4bf'); // Brand teal
        gradient.addColorStop(0.5, '#10b981'); // Emerald
        gradient.addColorStop(1, '#06b6d4'); // Cyan
        ctx.strokeStyle = gradient;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const sliceWidth = width / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * height) / 2;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }

        ctx.lineTo(width, height / 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.lineWidth = 1.0;
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
        x = 0;
        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = height / 2 - ((v - 1) * height * 0.35);
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }
        ctx.stroke();

      } else if (active) {
        phaseRef.current += 0.08;
        
        ctx.beginPath();
        ctx.lineWidth = 2.0;
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, '#2dd4bf');
        gradient.addColorStop(0.5, '#10b981');
        gradient.addColorStop(1, '#06b6d4');
        ctx.strokeStyle = gradient;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const points = 40;
        const sliceWidth = width / points;
        
        for (let i = 0; i <= points; i++) {
          const x = i * sliceWidth;
          const angle = (i / points) * Math.PI * 4 + phaseRef.current;
          const sineFactor = Math.sin(angle) * Math.cos(angle * 0.4);
          const edgeFade = Math.sin((i / points) * Math.PI);
          const y = (height / 2) + (sineFactor * (height * 0.35) * edgeFade);
          
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();

        ctx.beginPath();
        ctx.lineWidth = 1.0;
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.2)';
        for (let i = 0; i <= points; i++) {
          const x = i * sliceWidth;
          const angle = (i / points) * Math.PI * 3.2 - phaseRef.current * 0.8;
          const sineFactor = Math.sin(angle);
          const edgeFade = Math.sin((i / points) * Math.PI);
          const y = (height / 2) + (sineFactor * (height * 0.2) * edgeFade);
          
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
      }
    };

    draw();

    const resizeObserver = new ResizeObserver(() => {
      updateDprScaling();
    });
    
    resizeObserver.observe(canvas);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      resizeObserver.disconnect();
    };
  }, [isPlaying, isPaused]);

  return (
    <div className="w-full h-full relative flex items-center justify-center bg-white/[0.01] rounded-lg overflow-hidden border border-white/5 px-2">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
