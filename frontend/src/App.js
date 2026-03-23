/**
 * E.V.E - Enhanced Virtual Entity
 * Main HUD Interface
 */
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './App.css';

// Components
import { HolographicAvatar } from './components/HolographicAvatar';
import { MetaHumanAvatar } from './components/MetaHumanAvatar';
import { ControlPanel } from './components/ControlPanel';
import { ModeSwitch, getModeColor } from './components/ModeSwitch';
import { ChatPanel } from './components/ChatPanel';
import { ToolsPanel } from './components/ToolsPanel';
import { StatusBar } from './components/StatusBar';
import { SessionPanel } from './components/SessionPanel';
import { VisionPanel } from './components/VisionPanel';
import { FinancePanel } from './components/FinancePanel';
import { CodePanel } from './components/CodePanel';
import { HackerPanel } from './components/HackerPanel';
import { TradingPanel } from './components/TradingPanel';
import { CreativePanel } from './components/CreativePanel';
import { AgentsPanel } from './components/AgentsPanel';
import { MemoryPanel } from './components/MemoryPanel';
import { SpotifyPanel } from './components/SpotifyPanel';
import { useAudioAnalyzer } from './hooks/useAudioAnalyzer';
import { useVoice } from './hooks/useVoice';

// Services
import * as api from './services/api';

// Icons
import { 
  ChevronLeft, ChevronRight, Volume2, VolumeX, Mic, MicOff,
  Menu, X, Settings, MessageSquare, Eye, TrendingUp, Code,
  Shield, Palette, Users, Brain, Music, User
} from 'lucide-react';

function App() {
  // State
  const [mode, setMode] = useState('General');
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [leftTab, setLeftTab] = useState('tools'); // tools, vision, finance, code, hacker, trading, creative, agents, memory, spotify
  const [rightTab, setRightTab] = useState('chat'); // chat, sessions
  const [avatarMode, setAvatarMode] = useState('metahuman'); // 'holographic' or 'metahuman'
  
  // Avatar settings
  const [avatarSettings, setAvatarSettings] = useState({
    color: '#00F3FF',
    rotationSpeed: 0.25,
    glowIntensity: 1.6,
    displacementScale: 0.12,
    particleCount: 350,
    wireframe: true
  });

  // Audio
  const audioAnalyzer = useAudioAnalyzer();
  const voice = useVoice();
  const modeColor = getModeColor(mode);

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, []);

  // Load messages when session changes
  useEffect(() => {
    if (currentSessionId) {
      loadMessages(currentSessionId);
    }
  }, [currentSessionId]);

  const loadSessions = async () => {
    try {
      const data = await api.getSessions();
      setSessions(data);
      // Select first session if exists and none selected
      if (data.length > 0 && !currentSessionId) {
        setCurrentSessionId(data[0].id);
        setMode(data[0].mode);
      }
    } catch (err) {
      console.error('Failed to load sessions:', err);
    }
  };

  const loadMessages = async (sessionId) => {
    try {
      const data = await api.getMessages(sessionId);
      setMessages(data);
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  };

  const handleCreateSession = async () => {
    try {
      const session = await api.createSession("Nouvelle conversation", mode);
      setSessions(prev => [session, ...prev]);
      setCurrentSessionId(session.id);
      setMessages([]);
    } catch (err) {
      console.error('Failed to create session:', err);
    }
  };

  const handleSelectSession = async (sessionId) => {
    setCurrentSessionId(sessionId);
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setMode(session.mode);
    }
    setMobileMenuOpen(false);
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      await api.deleteSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (currentSessionId === sessionId) {
        const remaining = sessions.filter(s => s.id !== sessionId);
        if (remaining.length > 0) {
          setCurrentSessionId(remaining[0].id);
        } else {
          setCurrentSessionId(null);
          setMessages([]);
        }
      }
    } catch (err) {
      console.error('Failed to delete session:', err);
    }
  };

  const handleModeChange = async (newMode) => {
    setMode(newMode);
    if (currentSessionId) {
      try {
        await api.updateSessionMode(currentSessionId, newMode);
      } catch (err) {
        console.error('Failed to update mode:', err);
      }
    }
  };

  const handleSendMessage = useCallback(async (content) => {
    if (!currentSessionId || isLoading) return;

    setIsLoading(true);
    
    // Optimistic update - add user message immediately
    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content,
      session_id: currentSessionId
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const response = await api.sendMessage(currentSessionId, content, mode);
      
      // Update with real messages
      setMessages(prev => {
        const filtered = prev.filter(m => m.id !== tempUserMsg.id);
        return [...filtered, 
          { ...tempUserMsg, id: `user-${Date.now()}` },
          response.message
        ];
      });
      
      // Refresh sessions to update message count
      loadSessions();
    } catch (err) {
      console.error('Failed to send message:', err);
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
    } finally {
      setIsLoading(false);
    }
  }, [currentSessionId, isLoading, mode]);

  return (
    <div 
      className="eve-root" 
      data-testid="eve-root"
      style={{ '--mode-color': modeColor }}
    >
      {/* Background Effects */}
      <div className="eve-bg-grid" />
      <div className="eve-vignette" />
      <div className="eve-scanlines" />

      {/* Top Status Bar */}
      <header className="eve-top-bar" data-testid="eve-top-bar">
        <StatusBar mode={mode} sessionId={currentSessionId} />
      </header>

      {/* Mode Switch Bar */}
      <div className="eve-mode-bar" data-testid="eve-mode-bar">
        <ModeSwitch currentMode={mode} onModeChange={handleModeChange} />
        
        {/* Mobile menu toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 text-slate-400 hover:text-white"
          data-testid="mobile-menu-toggle"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Main Content Area */}
      <main className="eve-main">
        {/* Left Panel - Tools/Vision/Finance/Code */}
        <AnimatePresence mode="wait">
          {leftPanelOpen && (
            <motion.aside
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="eve-left-panel hidden lg:flex"
              data-testid="eve-left-panel"
            >
              <div className="h-full flex flex-col">
                {/* Tabs - Two rows */}
                <div className="border-b border-cyan-500/20 bg-black/30">
                  {/* Row 1 */}
                  <div className="flex">
                    {[
                      { id: 'tools', icon: Settings, label: 'OUTILS' },
                      { id: 'vision', icon: Eye, label: 'VISION' },
                      { id: 'finance', icon: TrendingUp, label: 'MARCHÉS' },
                      { id: 'code', icon: Code, label: 'CODE' },
                      { id: 'hacker', icon: Shield, label: 'HACK' },
                    ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setLeftTab(tab.id)}
                        className={`flex-1 py-2 px-1 flex items-center justify-center gap-1 
                          font-rajdhani text-[9px] font-semibold tracking-wider transition-colors
                          ${leftTab === tab.id 
                            ? 'text-cyan-400 border-b-2 border-cyan-400' 
                            : 'text-slate-500 hover:text-slate-300'
                          }`}
                        data-testid={`left-tab-${tab.id}`}
                      >
                        <tab.icon size={11} />
                        <span className="hidden xl:inline">{tab.label}</span>
                      </button>
                    ))}
                  </div>
                  {/* Row 2 */}
                  <div className="flex">
                    {[
                      { id: 'trading', icon: TrendingUp, label: 'TRADING' },
                      { id: 'creative', icon: Palette, label: 'CRÉATIF' },
                      { id: 'agents', icon: Users, label: 'AGENTS' },
                      { id: 'memory', icon: Brain, label: 'MÉMOIRE' },
                      { id: 'spotify', icon: Music, label: 'MUSIC' },
                    ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setLeftTab(tab.id)}
                        className={`flex-1 py-2 px-1 flex items-center justify-center gap-1 
                          font-rajdhani text-[9px] font-semibold tracking-wider transition-colors
                          ${leftTab === tab.id 
                            ? 'text-cyan-400 border-b-2 border-cyan-400' 
                            : 'text-slate-500 hover:text-slate-300'
                          }`}
                        data-testid={`left-tab-${tab.id}`}
                      >
                        <tab.icon size={11} />
                        <span className="hidden xl:inline">{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Tab Content */}
                <div className="flex-1 min-h-0">
                  {leftTab === 'tools' && <ToolsPanel mode={mode} />}
                  {leftTab === 'vision' && <VisionPanel mode={mode} />}
                  {leftTab === 'finance' && <FinancePanel mode={mode} />}
                  {leftTab === 'code' && <CodePanel mode={mode} />}
                  {leftTab === 'hacker' && <HackerPanel mode={mode} />}
                  {leftTab === 'trading' && <TradingPanel mode={mode} />}
                  {leftTab === 'creative' && <CreativePanel mode={mode} />}
                  {leftTab === 'agents' && <AgentsPanel mode={mode} />}
                  {leftTab === 'memory' && <MemoryPanel mode={mode} />}
                  {leftTab === 'spotify' && <SpotifyPanel mode={mode} />}
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Left Panel Toggle */}
        <button
          onClick={() => setLeftPanelOpen(!leftPanelOpen)}
          className="eve-panel-toggle eve-panel-toggle-left hidden lg:flex"
          data-testid="toggle-left-panel"
        >
          {leftPanelOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>

        {/* Avatar Mode Toggle - Fixed position below mode bar */}
        <div className="fixed top-[120px] left-1/2 -translate-x-1/2 z-50 flex gap-1 bg-black/70 backdrop-blur-md rounded-full p-1.5 border border-cyan-500/30 shadow-lg">
          <button
            onClick={() => setAvatarMode('metahuman')}
            className={`px-4 py-1.5 rounded-full text-[10px] font-semibold tracking-wider transition-all
              ${avatarMode === 'metahuman' 
                ? 'bg-cyan-500/30 text-cyan-400 border border-cyan-400/50' 
                : 'text-slate-500 hover:text-slate-300 border border-transparent'}`}
            data-testid="avatar-mode-metahuman"
          >
            <User size={12} className="inline mr-1" />
            METAHUMAN
          </button>
          <button
            onClick={() => setAvatarMode('holographic')}
            className={`px-4 py-1.5 rounded-full text-[10px] font-semibold tracking-wider transition-all
              ${avatarMode === 'holographic' 
                ? 'bg-purple-500/30 text-purple-400 border border-purple-400/50' 
                : 'text-slate-500 hover:text-slate-300 border border-transparent'}`}
            data-testid="avatar-mode-holographic"
          >
            HOLOGRAM
          </button>
        </div>

        {/* Center - 3D Avatar */}
        <div className="eve-center" data-testid="eve-center">

          {avatarMode === 'metahuman' ? (
            <MetaHumanAvatar
              color={avatarSettings.color}
              skinTone="#e0b8a0"
              audioDataRef={audioAnalyzer.audioDataRef}
              isSpeaking={voice.isSpeaking}
            />
          ) : (
            <HolographicAvatar
              size={1.8}
              color={avatarSettings.color}
              particleCount={avatarSettings.particleCount}
              rotationSpeed={avatarSettings.rotationSpeed}
              glowIntensity={avatarSettings.glowIntensity}
              displacementScale={avatarSettings.displacementScale}
              wireframe={avatarSettings.wireframe}
              audioDataRef={audioAnalyzer.audioDataRef}
            />
          )}

          {/* Avatar Controls - Mic button */}
          <div className="eve-avatar-controls" data-testid="eve-avatar-controls">
            <motion.button
              onClick={audioAnalyzer.isActive ? audioAnalyzer.stop : audioAnalyzer.startMicrophone}
              className="eve-control-btn"
              style={{ 
                borderColor: audioAnalyzer.isActive && audioAnalyzer.source === 'mic' 
                  ? avatarSettings.color : 'rgba(100,116,139,0.3)'
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              data-testid="mic-toggle"
            >
              {audioAnalyzer.isActive && audioAnalyzer.source === 'mic' 
                ? <Mic size={16} style={{ color: avatarSettings.color }} />
                : <MicOff size={16} className="text-slate-500" />
              }
            </motion.button>
          </div>

          {/* Welcome message if no session */}
          {!currentSessionId && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="eve-welcome"
              data-testid="eve-welcome"
            >
              <h2 
                className="font-rajdhani text-2xl font-bold tracking-wider mb-2"
                style={{ color: modeColor }}
              >
                Bienvenue
              </h2>
              <p className="font-mono text-sm text-slate-400 mb-4">
                Je suis E.V.E, votre assistante virtuelle avancée.
              </p>
              <motion.button
                onClick={handleCreateSession}
                className="px-6 py-2 rounded-sm font-rajdhani font-semibold tracking-wider
                  transition-colors duration-200"
                style={{
                  backgroundColor: `${modeColor}20`,
                  borderColor: modeColor,
                  borderWidth: '1px',
                  color: modeColor
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                data-testid="start-session-btn"
              >
                DÉMARRER UNE SESSION
              </motion.button>
            </motion.div>
          )}
        </div>

        {/* Control Panel for Avatar Settings - Outside eve-center */}
        <ControlPanel 
          settings={avatarSettings}
          onChange={setAvatarSettings}
          audio={{
            isActive: audioAnalyzer.isActive,
            source: audioAnalyzer.source,
            sensitivity: audioAnalyzer.sensitivity || 1.5,
            setSensitivity: audioAnalyzer.setSensitivity || (() => {}),
            startMic: audioAnalyzer.startMicrophone,
            startFile: audioAnalyzer.startFile,
            stopAll: audioAnalyzer.stop,
            fileName: audioAnalyzer.fileName
          }}
        />

        {/* Right Panel Toggle */}
        <button
          onClick={() => setRightPanelOpen(!rightPanelOpen)}
          className="eve-panel-toggle eve-panel-toggle-right hidden lg:flex"
          data-testid="toggle-right-panel"
        >
          {rightPanelOpen ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        {/* Right Panel - Chat & Sessions */}
        <AnimatePresence mode="wait">
          {rightPanelOpen && (
            <motion.aside
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="eve-right-panel hidden lg:flex"
              data-testid="eve-right-panel"
            >
              <div className="flex-1 flex flex-col gap-4">
                {/* Sessions */}
                <div className="h-48">
                  <SessionPanel
                    sessions={sessions}
                    currentSessionId={currentSessionId}
                    onSelectSession={handleSelectSession}
                    onCreateSession={handleCreateSession}
                    onDeleteSession={handleDeleteSession}
                    mode={mode}
                  />
                </div>
                
                {/* Chat */}
                <div className="flex-1">
                  <ChatPanel
                    messages={messages}
                    onSendMessage={handleSendMessage}
                    isLoading={isLoading}
                    mode={mode}
                    sessionId={currentSessionId}
                    voice={voice}
                  />
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="eve-mobile-overlay lg:hidden"
            data-testid="mobile-overlay"
          >
            <div className="eve-mobile-panel">
              <SessionPanel
                sessions={sessions}
                currentSessionId={currentSessionId}
                onSelectSession={handleSelectSession}
                onCreateSession={handleCreateSession}
                onDeleteSession={handleDeleteSession}
                mode={mode}
              />
            </div>
            <div className="eve-mobile-chat">
              <ChatPanel
                messages={messages}
                onSendMessage={handleSendMessage}
                isLoading={isLoading}
                mode={mode}
                sessionId={currentSessionId}
                voice={voice}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom HUD */}
      <footer className="eve-bottom-hud" data-testid="eve-bottom-hud">
        <div className="flex items-center gap-4">
          <span className="font-mono text-[10px] text-cyan-500/40">
            SYS.ONLINE
          </span>
          <span className="font-mono text-[10px] text-slate-600">
            WEBGL 2.0 • NEURAL NET ACTIVE
          </span>
          {audioAnalyzer.isActive && (
            <span className="flex items-center gap-1.5">
              <span 
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ backgroundColor: modeColor }}
              />
              <span className="font-mono text-[10px]" style={{ color: modeColor }}>
                AUDIO: {audioAnalyzer.source?.toUpperCase()}
              </span>
            </span>
          )}
          {voice.isRecording && (
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full animate-pulse bg-red-500" />
              <span className="font-mono text-[10px] text-red-400">
                REC
              </span>
            </span>
          )}
          {voice.isSpeaking && (
            <span className="flex items-center gap-1.5">
              <span 
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ backgroundColor: modeColor }}
              />
              <span className="font-mono text-[10px]" style={{ color: modeColor }}>
                TTS: ACTIVE
              </span>
            </span>
          )}
        </div>
        <div className="font-mono text-[10px] text-slate-600">
          E.V.E v2.0.0 • MEGA UPGRADES • EMERGENT LABS
        </div>
      </footer>
    </div>
  );
}

export default App;
