import React from 'react';

interface LogoProps {
  size?: number;
  className?: string;
}

export const BarakahIcon: React.FC<LogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        {/* Gradients for the crescent layers */}
        <linearGradient id="crescentGrad1" x1="20" y1="20" x2="180" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#064e3b" /> {/* Deep emerald */}
          <stop offset="50%" stopColor="#047857" /> {/* Emerald */}
          <stop offset="100%" stopColor="#059669" /> {/* Medium emerald */}
        </linearGradient>
        
        <linearGradient id="crescentGrad2" x1="40" y1="180" x2="160" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f766e" /> {/* Deep teal */}
          <stop offset="60%" stopColor="#0d9488" /> {/* Teal */}
          <stop offset="100%" stopColor="#2dd4bf" /> {/* Light mint/teal */}
        </linearGradient>

        <linearGradient id="crescentGrad3" x1="0" y1="100" x2="200" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#065f46" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>

        {/* Gradients for the lotus petals */}
        <linearGradient id="petalCentralGrad" x1="100" y1="50" x2="100" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6ee7b7" /> {/* Very light green */}
          <stop offset="100%" stopColor="#047857" /> {/* Deep emerald */}
        </linearGradient>

        <linearGradient id="petalSideGrad1" x1="70" y1="60" x2="110" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>

        <linearGradient id="petalSideGrad2" x1="130" y1="60" x2="90" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>

        {/* Gold accent gradient */}
        <linearGradient id="goldGrad" x1="60" y1="90" x2="140" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" /> {/* Amber */}
          <stop offset="50%" stopColor="#f59e0b" /> {/* Dark Gold */}
          <stop offset="100%" stopColor="#d97706" /> {/* Deep Gold/Bronze */}
        </linearGradient>

        {/* Subtle drop shadow */}
        <filter id="logoShadow" x="-10%" y="-10%" width="120%" height="120%" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#000000" floodOpacity="0.35" />
        </filter>
      </defs>

      {/* Main Container with Shadow */}
      <g filter="url(#logoShadow)">
        {/* === OUTER CIRCULAR BADGE FRAME (Matches the elegant white/gold medallion in the brand guidelines) === */}
        {/* Subtle outer glowing white/glass ring */}
        <circle 
          cx="100" 
          cy="100" 
          r="92" 
          fill="rgba(255, 255, 255, 0.03)" 
          stroke="rgba(255, 255, 255, 0.15)" 
          strokeWidth="1.5" 
        />
        {/* Elegant inner gold circle line */}
        <circle 
          cx="100" 
          cy="100" 
          r="86" 
          fill="none" 
          stroke="url(#goldGrad)" 
          strokeWidth="1" 
          opacity="0.35" 
          strokeDasharray="4 2"
        />

        {/* === CRESCENT MOON (Multi-layered modern geometric swirls) === */}
        <g id="crescent-moon" transform="translate(0, 0)">
          {/* Layer 1: Base thick outer crescent curve */}
          <path
            d="M 125,25 
               C 65,25 25,70 25,115 
               C 25,165 75,190 125,175 
               C 145,169 162,157 172,143
               C 150,165 110,170 85,155
               C 55,137 45,95 75,55
               C 90,35 110,27 125,25 Z"
            fill="url(#crescentGrad1)"
          />

          {/* Layer 2: Dynamic inner swooshing crescent blade */}
          <path
            d="M 115,35
               C 70,40 38,80 38,125
               C 38,160 68,180 100,178
               C 118,177 135,170 148,158
               C 125,170 95,165 78,145
               C 55,118 60,78 95,48
               C 102,42 109,38 115,35 Z"
            fill="url(#crescentGrad2)"
            opacity="0.95"
          />

          {/* Layer 3: Delicate bottom crescent curve that wraps elegantly up */}
          <path
            d="M 60,150
               C 80,175 115,182 145,172
               C 165,165 178,148 185,130
               C 172,150 150,162 125,164
               C 95,166 72,152 60,150 Z"
            fill="url(#crescentGrad3)"
            opacity="0.85"
          />
        </g>

        {/* === LOTUS FLOWER (Enclosed elegantly inside the crescent) === */}
        <g id="lotus-flower" transform="translate(10, 0)">
          {/* Petal 1: Far Left (Outer Left) */}
          <path
            d="M 68,103 
               C 42,90 50,68 62,60 
               C 74,52 82,75 80,95 
               C 79,99 75,103 68,103 Z"
            fill="url(#petalSideGrad1)"
            opacity="0.8"
          />

          {/* Petal 2: Far Right (Outer Right) */}
          <path
            d="M 132,103 
               C 158,90 150,68 138,60 
               C 126,52 118,75 120,95 
               C 121,99 125,103 132,103 Z"
            fill="url(#petalSideGrad2)"
            opacity="0.8"
          />

          {/* Petal 3: Inner Left */}
          <path
            d="M 80,110 
               C 55,90 65,58 82,48 
               C 92,42 100,70 95,102 
               C 94,106 88,110 80,110 Z"
            fill="url(#petalSideGrad1)"
          />

          {/* Petal 4: Inner Right */}
          <path
            d="M 120,110 
               C 145,90 135,58 118,48 
               C 108,42 100,70 105,102 
               C 106,106 112,110 120,110 Z"
            fill="url(#petalSideGrad2)"
          />

          {/* Petal 5: Centerpiece (Central standing petal) */}
          <path
            d="M 100,115
               C 83,95 83,45 100,32
               C 117,45 117,95 100,115 Z"
            fill="url(#petalCentralGrad)"
          />

          {/* === GOLDEN FILAMENT AND BASE EMBELLISHMENTS === */}
          
          {/* Golden base arching lines tracing the lotus bottom */}
          <path
            d="M 65,100 C 80,112 120,112 135,100"
            stroke="url(#goldGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          <path
            d="M 50,112 C 75,128 125,128 150,112"
            stroke="url(#goldGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.75"
          />

          {/* Central golden seed/dot at the heart of the lotus */}
          <circle cx="100" cy="98" r="4.5" fill="url(#goldGrad)" />
          
          {/* Graceful fine gold rays rising from the base */}
          <path
            d="M 100,98 L 100,75
               M 100,98 L 88,85
               M 100,98 L 112,85"
            stroke="url(#goldGrad)"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.8"
          />
        </g>

        {/* === GOLDEN ARABESQUE PATTERNS (Engraved ornaments on the rightmost curves) === */}
        <g id="gold-arabesque-ornaments" transform="translate(10, 0)" opacity="0.95">
          {/* Flowing scroll curves on the bottom right petal/leaf section to match brand illustration */}
          <path
            d="M 132,103 
               C 138,106 145,103 148,97 
               C 151,91 146,85 140,88
               C 134,91 136,100 142,101
               C 146,102 152,98 155,95"
            stroke="url(#goldGrad)"
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 140,112 
               C 147,115 154,110 156,103
               C 158,96 151,91 145,95"
            stroke="url(#goldGrad)"
            strokeWidth="1.2"
            fill="none"
            strokeLinecap="round"
            opacity="0.8"
          />
        </g>

        {/* === RUB EL HIZB (Golden 8-pointed star on the right) === */}
        <g id="rub-el-hizb" transform="translate(162, 85)" filter="drop-shadow(0px 2px 4px rgba(0,0,0,0.3))">
          {/* Main 8-pointed star created by rotating two rounded squares */}
          <rect 
            x="-6.5" 
            y="-6.5" 
            width="13" 
            height="13" 
            rx="1.8" 
            fill="url(#goldGrad)" 
          />
          <rect 
            x="-6.5" 
            y="-6.5" 
            width="13" 
            height="13" 
            rx="1.8" 
            fill="url(#goldGrad)" 
            transform="rotate(45)" 
          />
          {/* Elegant tiny central circle/gem of the star */}
          <circle cx="0" cy="0" r="2.2" fill="#047857" />
          <circle cx="0" cy="0" r="1" fill="#6ee7b7" />
        </g>
      </g>
    </svg>
  );
};

export const BarakahFullLogo: React.FC<LogoProps & { showSubtitle?: boolean }> = ({ 
  size = 48, 
  className = '',
  showSubtitle = true 
}) => {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <BarakahIcon size={size} />
      <div className="flex flex-col text-left">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white font-serif leading-none bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-emerald-200">
          Barakah
        </h1>
        {showSubtitle && (
          <p className="text-[10px] md:text-xs font-mono tracking-widest text-emerald-400 font-bold uppercase mt-1">
            Digital Tasbih & Growth
          </p>
        )}
      </div>
    </div>
  );
};
