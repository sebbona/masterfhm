/**
 * E.V.E Status Bar Component
 * Top HUD bar with system info
 */
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Wifi, Clock, Cpu } from 'lucide-react';
import { getModeColor } from './ModeSwitch';

export const StatusBar = ({ mode, sessionId }) => {
  const [time, setTime] = useState(new Date());
  const modeColor = getModeColor(mode);

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (date) => {
    return date.toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('fr-FR', { 
      weekday: 'short',
      day: '2-digit', 
      month: 'short'
    });
  };

  return (
    <div 
      className="h-full flex items-center justify-between px-6"
      data-testid="status-bar"
    >
      {/* Left: Logo & Title */}
      <div className="flex items-center gap-4">
        <motion.div 
          className="flex items-center gap-3"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          {/* Animated logo */}
          <div 
            className="w-10 h-10 rounded-sm flex items-center justify-center relative"
            style={{ 
              border: `1px solid ${modeColor}40`,
              backgroundColor: `${modeColor}10`
            }}
          >
            <motion.div
              animate={{ 
                boxShadow: [
                  `0 0 10px ${modeColor}40`,
                  `0 0 20px ${modeColor}60`,
                  `0 0 10px ${modeColor}40`
                ]
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0 rounded-sm"
            />
            <span 
              className="font-rajdhani text-lg font-bold"
              style={{ color: modeColor }}
            >
              E
            </span>
          </div>
          
          <div>
            <h1 
              className="font-rajdhani text-lg font-bold tracking-[0.2em]"
              style={{ color: modeColor }}
            >
              E.V.E
            </h1>
            <p className="font-mono text-[9px] text-slate-500 tracking-wider -mt-0.5">
              ENHANCED VIRTUAL ENTITY
            </p>
          </div>
        </motion.div>
      </div>

      {/* Center: Status indicators */}
      <div className="hidden md:flex items-center gap-6">
        <StatusIndicator 
          icon={Activity} 
          label="NEURAL" 
          value="ACTIVE" 
          color="#39FF14" 
        />
        <StatusIndicator 
          icon={Wifi} 
          label="NETWORK" 
          value="ONLINE" 
          color="#00F0FF" 
        />
        <StatusIndicator 
          icon={Cpu} 
          label="MODE" 
          value={mode.toUpperCase()} 
          color={modeColor} 
        />
      </div>

      {/* Right: Time & Session */}
      <motion.div 
        className="flex items-center gap-6"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <div className="text-right">
          <div className="flex items-center gap-2 justify-end">
            <Clock size={12} className="text-slate-500" />
            <span className="font-mono text-sm text-slate-300">
              {formatTime(time)}
            </span>
          </div>
          <span className="font-mono text-[10px] text-slate-500">
            {formatDate(time)}
          </span>
        </div>
        
        {sessionId && (
          <div className="hidden lg:block pl-6 border-l border-cyan-500/20">
            <span className="font-mono text-[10px] text-slate-500 block">
              SESSION
            </span>
            <span className="font-mono text-xs text-cyan-500/80">
              {sessionId.slice(0, 8)}...
            </span>
          </div>
        )}
      </motion.div>
    </div>
  );
};

const StatusIndicator = ({ icon: Icon, label, value, color }) => (
  <div className="flex items-center gap-2">
    <div 
      className="w-1.5 h-1.5 rounded-full animate-pulse"
      style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }}
    />
    <div>
      <span className="font-mono text-[9px] text-slate-500 block">{label}</span>
      <span 
        className="font-mono text-[10px] font-medium"
        style={{ color }}
      >
        {value}
      </span>
    </div>
  </div>
);

export default StatusBar;
