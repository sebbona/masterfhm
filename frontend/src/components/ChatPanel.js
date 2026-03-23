/**
 * E.V.E Chat Panel Component
 * Glassmorphic chat interface with HUD aesthetics + Voice Support
 */
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Loader2, Search, Sparkles, Mic, MicOff, Volume2, VolumeX, Square } from 'lucide-react';
import { getModeColor } from './ModeSwitch';

export const ChatPanel = ({ 
  messages, 
  onSendMessage, 
  isLoading, 
  mode,
  sessionId,
  voice // voice hook passed from parent
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const modeColor = getModeColor(mode);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-speak last assistant message if voice is available
  useEffect(() => {
    if (voice && messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.role === 'assistant' && !voice.isSpeaking && !isLoading) {
        // Auto-speak is optional - user can click speaker icon instead
      }
    }
  }, [messages, voice, isLoading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput('');
  };

  // Voice recording handlers
  const handleVoiceToggle = async () => {
    if (!voice) return;
    
    if (voice.isRecording) {
      try {
        const transcript = await voice.stopRecording();
        if (transcript && transcript.trim()) {
          setInput(transcript);
          // Optionally auto-send
          // onSendMessage(transcript.trim());
        }
      } catch (err) {
        console.error('Voice recording error:', err);
      }
    } else {
      voice.startRecording();
    }
  };

  const handleSpeak = (text) => {
    if (!voice) return;
    
    if (voice.isSpeaking) {
      voice.stopSpeaking();
    } else {
      voice.speak(text);
    }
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
        <div className="flex items-center gap-2">
          {voice?.isSpeaking && (
            <span className="flex items-center gap-1 text-[10px] font-mono" style={{ color: modeColor }}>
              <Volume2 size={12} className="animate-pulse" />
              SPEAKING
            </span>
          )}
          <span className="font-mono text-[10px] text-slate-500">
            {messages.length} MSG
          </span>
        </div>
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
                  max-w-[85%] px-4 py-3 rounded-sm relative group overflow-hidden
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
                    
                    {/* Speak button for assistant messages */}
                    {voice && (
                      <button
                        onClick={() => handleSpeak(msg.content)}
                        className="ml-auto p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity
                          hover:bg-slate-700/50"
                        data-testid={`speak-msg-${idx}`}
                        title={voice.isSpeaking ? "Arrêter" : "Écouter"}
                      >
                        {voice.isSpeaking ? (
                          <VolumeX size={12} className="text-slate-400" />
                        ) : (
                          <Volume2 size={12} style={{ color: modeColor }} />
                        )}
                      </button>
                    )}
                  </div>
                )}
                <p className="font-mono text-sm leading-relaxed whitespace-pre-wrap break-words overflow-wrap-anywhere">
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

      {/* Voice Error */}
      {voice?.error && (
        <div className="px-4 py-2 bg-red-500/10 border-t border-red-500/30">
          <p className="font-mono text-xs text-red-400">{voice.error}</p>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-cyan-500/20">
        <div className="flex gap-2">
          {/* Voice Recording Button */}
          {voice && (
            <motion.button
              type="button"
              onClick={handleVoiceToggle}
              disabled={isLoading || voice.isTranscribing || !sessionId}
              data-testid="voice-record-btn"
              className={`
                px-3 py-3 rounded-sm border transition-all duration-200
                disabled:opacity-30 disabled:cursor-not-allowed
                ${voice.isRecording 
                  ? 'bg-red-500/20 border-red-500/60' 
                  : 'bg-slate-800/50 border-slate-600/30 hover:border-cyan-500/40'
                }
              `}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              title={voice.isRecording ? "Arrêter l'enregistrement" : "Enregistrer un message vocal"}
            >
              {voice.isTranscribing ? (
                <Loader2 size={18} className="animate-spin text-cyan-400" />
              ) : voice.isRecording ? (
                <Square size={18} className="text-red-400 animate-pulse" fill="currentColor" />
              ) : (
                <Mic size={18} className="text-slate-400" />
              )}
            </motion.button>
          )}

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={voice?.isRecording ? "Enregistrement en cours..." : "Entrez votre message..."}
            disabled={isLoading || !sessionId || voice?.isRecording || voice?.isTranscribing}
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
          {voice && <span>• Clic micro pour message vocal</span>}
        </div>
      </form>
    </div>
  );
};

export default ChatPanel;
