/**
 * E.V.E Session Panel Component
 * Conversation history sidebar
 */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, MessageSquare, Trash2, ChevronRight } from 'lucide-react';
import { getModeColor } from './ModeSwitch';

export const SessionPanel = ({ 
  sessions, 
  currentSessionId, 
  onSelectSession, 
  onCreateSession,
  onDeleteSession,
  mode 
}) => {
  const modeColor = getModeColor(mode);

  return (
    <div 
      className="h-full flex flex-col bg-black/50 backdrop-blur-xl border border-cyan-500/20 rounded-sm overflow-hidden"
      data-testid="session-panel"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-500/20 flex items-center justify-between">
        <span className="font-rajdhani text-sm font-semibold tracking-wider text-slate-300">
          SESSIONS
        </span>
        <motion.button
          onClick={onCreateSession}
          data-testid="new-session-btn"
          className="p-1.5 rounded-sm border transition-colors duration-200"
          style={{
            backgroundColor: `${modeColor}10`,
            borderColor: `${modeColor}30`,
            color: modeColor
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Plus size={14} strokeWidth={2} />
        </motion.button>
      </div>

      {/* Sessions List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin scrollbar-thumb-cyan-500/20">
        <AnimatePresence mode="popLayout">
          {sessions.map((session, idx) => {
            const isActive = session.id === currentSessionId;
            
            return (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: idx * 0.02 }}
                data-testid={`session-item-${session.id}`}
                className={`
                  group relative flex items-center gap-3 px-3 py-2.5 rounded-sm cursor-pointer
                  transition-colors duration-150
                  ${isActive 
                    ? 'bg-cyan-500/10 border border-cyan-500/30' 
                    : 'bg-slate-900/20 border border-transparent hover:border-slate-700/50 hover:bg-slate-800/30'
                  }
                `}
                onClick={() => onSelectSession(session.id)}
              >
                {/* Icon */}
                <MessageSquare 
                  size={14} 
                  className={isActive ? 'text-cyan-400' : 'text-slate-500'}
                  strokeWidth={1.5}
                />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <span className={`
                    font-rajdhani text-xs font-medium truncate block
                    ${isActive ? 'text-cyan-300' : 'text-slate-400'}
                  `}>
                    {session.name}
                  </span>
                  <span className="font-mono text-[9px] text-slate-600">
                    {session.message_count || 0} messages • {session.mode}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    data-testid={`delete-session-${session.id}`}
                    className="p-1 rounded-sm hover:bg-red-500/20 text-slate-500 hover:text-red-400
                      transition-colors duration-150"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                {isActive && (
                  <ChevronRight size={12} className="text-cyan-500" />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {sessions.length === 0 && (
          <div className="text-center py-8">
            <MessageSquare size={24} className="mx-auto text-slate-600 mb-2" />
            <p className="font-mono text-xs text-slate-500">
              Aucune session
            </p>
            <button
              onClick={onCreateSession}
              className="mt-2 font-mono text-xs text-cyan-500 hover:text-cyan-400"
            >
              + Nouvelle conversation
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SessionPanel;
