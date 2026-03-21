/**
 * E.V.E Mode Switch Component
 * Futuristic mode selector with neon aesthetics
 */
import React from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, Coffee, Brain, Cpu, Code, Shield 
} from 'lucide-react';

const MODES = [
  { id: "General", icon: Cpu, label: "GÉNÉRAL", color: "#00F0FF" },
  { id: "Trading", icon: TrendingUp, label: "TRADING", color: "#39FF14" },
  { id: "Chill", icon: Coffee, label: "CHILL", color: "#FF007F" },
  { id: "Expert", icon: Brain, label: "EXPERT", color: "#FFB000" },
  { id: "Dev", icon: Code, label: "DEV", color: "#00FF41" },
  { id: "Hacker", icon: Shield, label: "HACKER", color: "#FF003C" },
];

export const ModeSwitch = ({ currentMode, onModeChange }) => {
  return (
    <div className="flex gap-1 p-1 bg-black/40 backdrop-blur-md border border-cyan-500/20 rounded-sm">
      {MODES.map((mode) => {
        const Icon = mode.icon;
        const isActive = currentMode === mode.id;
        
        return (
          <motion.button
            key={mode.id}
            data-testid={`mode-switch-${mode.id.toLowerCase()}`}
            onClick={() => onModeChange(mode.id)}
            className={`
              relative px-3 py-2 flex items-center gap-2 rounded-sm
              transition-colors duration-200
              ${isActive 
                ? 'text-white' 
                : 'text-slate-400 hover:text-slate-200'
              }
            `}
            style={{
              backgroundColor: isActive ? `${mode.color}15` : 'transparent',
              borderColor: isActive ? mode.color : 'transparent',
              borderWidth: '1px',
              borderStyle: 'solid'
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Icon 
              size={14} 
              style={{ color: isActive ? mode.color : 'currentColor' }}
              strokeWidth={1.5}
            />
            <span 
              className="font-rajdhani text-xs font-semibold tracking-wider hidden sm:block"
              style={{ color: isActive ? mode.color : 'currentColor' }}
            >
              {mode.label}
            </span>
            
            {isActive && (
              <motion.div
                layoutId="mode-glow"
                className="absolute inset-0 rounded-sm pointer-events-none"
                style={{
                  boxShadow: `0 0 15px ${mode.color}40, inset 0 0 15px ${mode.color}10`
                }}
                initial={false}
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
};

export const getModeColor = (mode) => {
  const found = MODES.find(m => m.id === mode);
  return found ? found.color : "#00F0FF";
};

export default ModeSwitch;
