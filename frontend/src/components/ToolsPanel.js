/**
 * E.V.E Tools Panel Component
 * Command center style tool list
 */
import React from 'react';
import { motion } from 'framer-motion';
import { 
  Search, Globe, TrendingUp, Code, Terminal, Database,
  Eye, Mic, Volume2, Camera, Wifi, Shield, Cpu, Zap,
  MessageSquare, FileText, Calculator, Clock, Settings, HelpCircle
} from 'lucide-react';
import { getModeColor } from './ModeSwitch';

const TOOLS = [
  { id: 1, icon: Search, name: "Recherche Web", status: "ONLINE", desc: "DuckDuckGo" },
  { id: 2, icon: MessageSquare, name: "Chat IA", status: "ONLINE", desc: "Claude Sonnet" },
  { id: 3, icon: Globe, name: "Actualités", status: "READY", desc: "News Feed" },
  { id: 4, icon: TrendingUp, name: "Marchés", status: "READY", desc: "Finance API" },
  { id: 5, icon: Code, name: "Code Gen", status: "ONLINE", desc: "Multi-lang" },
  { id: 6, icon: Terminal, name: "Terminal", status: "STANDBY", desc: "Shell Exec" },
  { id: 7, icon: Database, name: "Mémoire", status: "ONLINE", desc: "MongoDB" },
  { id: 8, icon: Eye, name: "Vision", status: "STANDBY", desc: "Camera AI" },
  { id: 9, icon: Mic, name: "STT", status: "STANDBY", desc: "Whisper" },
  { id: 10, icon: Volume2, name: "TTS", status: "STANDBY", desc: "Voice Synth" },
  { id: 11, icon: Camera, name: "Screenshot", status: "READY", desc: "Capture" },
  { id: 12, icon: Wifi, name: "Network", status: "ONLINE", desc: "API Bridge" },
  { id: 13, icon: Shield, name: "Security", status: "ACTIVE", desc: "Encryption" },
  { id: 14, icon: Cpu, name: "Compute", status: "ONLINE", desc: "Processing" },
  { id: 15, icon: Zap, name: "Quick Act", status: "READY", desc: "Shortcuts" },
  { id: 16, icon: FileText, name: "Documents", status: "READY", desc: "Parser" },
  { id: 17, icon: Calculator, name: "Math", status: "ONLINE", desc: "Calculator" },
  { id: 18, icon: Clock, name: "Scheduler", status: "STANDBY", desc: "Tasks" },
  { id: 19, icon: Settings, name: "Config", status: "READY", desc: "Settings" },
  { id: 20, icon: HelpCircle, name: "Aide", status: "ONLINE", desc: "Docs" },
];

const STATUS_COLORS = {
  ONLINE: "#39FF14",
  ACTIVE: "#00F0FF",
  READY: "#FFB000",
  STANDBY: "#64748B",
};

export const ToolsPanel = ({ mode }) => {
  const modeColor = getModeColor(mode);

  return (
    <div 
      className="h-full flex flex-col bg-black/50 backdrop-blur-xl border border-cyan-500/20 rounded-sm overflow-hidden"
      data-testid="tools-panel"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-500/20">
        <div className="flex items-center justify-between">
          <span className="font-rajdhani text-sm font-semibold tracking-wider text-slate-300">
            OUTILS SYSTÈME
          </span>
          <span className="font-mono text-[10px] text-cyan-500/60">
            {TOOLS.filter(t => t.status === "ONLINE" || t.status === "ACTIVE").length}/20 ACTIFS
          </span>
        </div>
      </div>

      {/* Tools List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin scrollbar-thumb-cyan-500/20">
        {TOOLS.map((tool, idx) => {
          const Icon = tool.icon;
          const statusColor = STATUS_COLORS[tool.status];
          
          return (
            <motion.div
              key={tool.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.03 }}
              data-testid={`tool-item-${tool.id}`}
              className="group flex items-center gap-3 px-3 py-2 rounded-sm
                bg-slate-900/30 border border-transparent
                hover:border-cyan-500/20 hover:bg-slate-800/30
                transition-colors duration-150 cursor-pointer"
            >
              {/* Icon */}
              <div 
                className="w-8 h-8 flex items-center justify-center rounded-sm"
                style={{ 
                  backgroundColor: `${modeColor}10`,
                  border: `1px solid ${modeColor}20`
                }}
              >
                <Icon size={14} style={{ color: modeColor }} strokeWidth={1.5} />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-rajdhani text-xs font-semibold text-slate-300 truncate">
                    {tool.name}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-500">
                  {tool.desc}
                </span>
              </div>

              {/* Status */}
              <div className="flex items-center gap-1.5">
                <div 
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ 
                    backgroundColor: statusColor,
                    boxShadow: tool.status === "ONLINE" || tool.status === "ACTIVE" 
                      ? `0 0 6px ${statusColor}` 
                      : 'none'
                  }}
                />
                <span 
                  className="font-mono text-[9px] tracking-wider"
                  style={{ color: statusColor }}
                >
                  {tool.status}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Footer Stats */}
      <div className="px-4 py-2 border-t border-cyan-500/20 flex justify-between">
        <span className="font-mono text-[10px] text-slate-500">
          SYS.MEM: 847MB
        </span>
        <span className="font-mono text-[10px] text-cyan-500/60">
          CPU: 12%
        </span>
      </div>
    </div>
  );
};

export default ToolsPanel;
