/**
 * E.V.E Chat Panel Component
 * Glassmorphic chat interface with HUD aesthetics
 */
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Loader2, Search, Sparkles } from 'lucide-react';
import { getModeColor } from './ModeSwitch';

export const ChatPanel = ({ 
  messages, 
  onSendMessage, 
  isLoading, 
  mode,
  sessionId
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const modeColor = getModeColor(mode);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div 
      className="h-full flex flex-col bg-black/50 backdrop-blur-xl border border-cyan-500/20 rounded-sm overflow-hidden"
      data-testid="chat-panel"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div 
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ backgroundColor: modeColor, boxShadow: `0 0 8px ${modeColor}` }}
          />
          <span className="font-rajdhani text-sm font-semibold tracking-wider text-slate-300">
            TERMINAL E.V.E
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          {messages.length} MSG
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-cyan-500/20">
        <AnimatePresence mode="popLayout">
          {messages.map((msg, idx) => (
            <motion.div
              key={msg.id || idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              data-testid={`message-${msg.role}`}
            >
              <div 
                className={`
                  max-w-[85%] px-4 py-3 rounded-sm
                  ${msg.role === 'user' 
                    ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-100' 
                    : 'bg-slate-800/50 border border-slate-600/30 text-slate-200'
                  }
                `}
              >
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles size={12} style={{ color: modeColor }} />
                    <span 
                      className="font-rajdhani text-xs font-semibold tracking-wider"
                      style={{ color: modeColor }}
                    >
                      E.V.E
                    </span>
                    {msg.metadata?.tools_used?.length > 0 && (
                      <span className="flex items-center gap-1 text-[10px] text-slate-500">
                        <Search size={10} />
                        WEB
                      </span>
                    )}
                  </div>
                )}
                <p className="font-mono text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.content}
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="px-4 py-3 bg-slate-800/50 border border-slate-600/30 rounded-sm">
              <div className="flex items-center gap-2">
                <Loader2 
                  size={14} 
                  className="animate-spin"
                  style={{ color: modeColor }}
                />
                <span className="font-mono text-xs text-slate-400">
                  E.V.E analyse...
                </span>
              </div>
            </div>
          </motion.div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-cyan-500/20">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Entrez votre message..."
            disabled={isLoading || !sessionId}
            data-testid="chat-input"
            className="flex-1 px-4 py-3 bg-black/40 border border-cyan-500/20 rounded-sm
              font-mono text-sm text-slate-200 placeholder-slate-500
              focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-colors duration-200"
            style={{
              caretColor: modeColor
            }}
          />
          <motion.button
            type="submit"
            disabled={isLoading || !input.trim() || !sessionId}
            data-testid="chat-submit"
            className="px-4 py-3 rounded-sm border transition-colors duration-200
              disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              backgroundColor: `${modeColor}15`,
              borderColor: `${modeColor}40`,
              color: modeColor
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {isLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Send size={18} strokeWidth={1.5} />
            )}
          </motion.button>
        </div>
        
        {/* Quick commands hint */}
        <div className="mt-2 flex gap-3 text-[10px] font-mono text-slate-600">
          <span>[search: query] recherche web</span>
        </div>
      </form>
    </div>
  );
};

export default ChatPanel;
