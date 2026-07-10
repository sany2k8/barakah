import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '../lib/utils';

export interface DropdownOption {
  value: string;
  label: string;
}

interface CustomDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  className?: string;
  align?: 'left' | 'right';
  listWidthClass?: string;
}

export const CustomDropdown: React.FC<CustomDropdownProps> = ({
  value,
  onChange,
  options,
  className,
  align = 'left',
  listWidthClass = 'w-full min-w-[180px]'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value) || options[0];

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className={cn("relative inline-block", className?.includes('w-full') && 'w-full')} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center justify-between gap-2 bg-slate-900/80 hover:bg-slate-800 border border-white/25 rounded-full px-4 py-2 text-xs text-white font-black tracking-wider uppercase transition-all duration-200 cursor-pointer shadow-inner focus:outline-none focus:border-brand/50 hover:shadow-[0_0_12px_rgba(45,212,191,0.15)]",
          isOpen && "border-brand/60 bg-slate-800 shadow-[0_0_15px_rgba(45,212,191,0.2)]",
          className
        )}
      >
        <span className="truncate">{selectedOption?.label}</span>
        <ChevronDown 
          size={14} 
          className={cn(
            "text-white/60 transition-transform duration-300 shrink-0", 
            isOpen && "transform rotate-180 text-brand"
          )} 
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={cn(
              "absolute z-50 mt-2 bg-slate-950/98 backdrop-blur-2xl border border-white/10 rounded-2xl p-1.5 shadow-2xl max-h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10",
              align === 'right' ? 'right-0' : 'left-0',
              listWidthClass
            )}
          >
            <div className="space-y-0.5">
              {options.map((option, idx) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={`${option.value}-${idx}`}
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setIsOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 text-left rounded-xl transition-all duration-150 text-[10px] uppercase font-bold tracking-widest cursor-pointer",
                      isSelected 
                        ? "bg-brand/10 text-brand border-l-2 border-brand font-black" 
                        : "text-white/60 hover:text-white hover:bg-white/5"
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && (
                      <Check size={12} className="text-brand shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
