/**
 * AgentsPanel - Multi-Agent System Interface
 * Interact with specialized AI agents
 */
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, Bot, MessageSquare, Loader2, Send, Zap,
  Code, BarChart3, Palette, Search, Dumbbell, Shield
} from 'lucide-react';
import { getModeColor } from './ModeSwitch';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// Agent icon mapping
const agentIcons = {
  assistant: Bot,
  coder: Code,
  analyst: BarChart3,
  creative: Palette,
  researcher: Search,
  coach: Dumbbell,
  security: Shield
};

export const AgentsPanel = ({ mode = 'General' }) => {
  const modeColor = getModeColor(mode);
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [message, setMessage] = useState('');
  const [conversation, setConversation] = useState([]);
  const [loading, setLoading] = useState(false);
  const [multiAgentMode, setMultiAgentMode] = useState(false);
  const [selectedAgents, setSelectedAgents] = useState([]);
  const [collaborationMode, setCollaborationMode] = useState('sequential');

  useEffect(() => {
    loadAgents();
  }, []);

  const loadAgents = async () => {
    try {
      const response = await fetch(`${API_URL}/api/agents/profiles`);
      const data = await response.json();
      setAgents(data.agents || []);
    } catch (err) {
      console.error('Failed to load agents:', err);
    }
  };

  const sendMessage = async () => {
    if (!message.trim()) return;
    
    const userMessage = message;
    setMessage('');
    setConversation(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      if (multiAgentMode && selectedAgents.length > 1) {
        // Multi-agent collaboration
        const response = await fetch(`${API_URL}/api/agents/collaborate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            task: userMessage,
            agents: selectedAgents,
            mode: collaborationMode
          })
        });
        const data = await response.json();
        
        // Add all agent responses
        data.results?.forEach(result => {
          setConversation(prev => [...prev, {
            role: 'assistant',
            agent: result.agent,
            agentName: result.metadata?.agent_name,
            icon: result.metadata?.icon,
            color: result.metadata?.color,
            content: result.response,
            round: result.round,
            type: result.type
          }]);
        });
      } else if (selectedAgent) {
        // Single agent chat
        const response = await fetch(`${API_URL}/api/agents/chat/${selectedAgent.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: userMessage })
        });
        const data = await response.json();
        
        setConversation(prev => [...prev, {
          role: 'assistant',
          agent: data.agent,
          agentName: data.metadata?.agent_name,
          icon: data.metadata?.icon,
          color: data.metadata?.color,
          content: data.response
        }]);
      } else {
        // Auto-delegate
        const response = await fetch(`${API_URL}/api/agents/delegate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: userMessage })
        });
        const data = await response.json();
        
        if (data.response) {
          setConversation(prev => [...prev, {
            role: 'assistant',
            agent: data.response.agent,
            agentName: data.response.metadata?.agent_name,
            content: data.response.response
          }]);
        } else if (data.results) {
          data.results.forEach(result => {
            setConversation(prev => [...prev, {
              role: 'assistant',
              agent: result.agent,
              agentName: result.metadata?.agent_name,
              content: result.response
            }]);
          });
        }
      }
    } catch (err) {
      setConversation(prev => [...prev, {
        role: 'error',
        content: `Erreur: ${err.message}`
      }]);
    }
    setLoading(false);
  };

  const toggleAgentSelection = (agentId) => {
    setSelectedAgents(prev => 
      prev.includes(agentId) 
        ? prev.filter(id => id !== agentId)
        : [...prev, agentId]
    );
  };

  const AgentCard = ({ agent, isSelected, onClick, compact = false }) => {
    const Icon = agentIcons[agent.id] || Bot;
    
    return (
      <motion.button
        onClick={onClick}
        className={`${compact ? 'p-2' : 'p-3'} rounded-lg text-left transition-all border
          ${isSelected 
            ? 'bg-cyan-500/20 border-cyan-500/50' 
            : 'bg-slate-800/30 border-slate-700/50 hover:border-slate-600'
          }`}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        data-testid={`agent-card-${agent.id}`}
      >
        <div className="flex items-center gap-2">
          <div 
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ backgroundColor: `${agent.color}20` }}
          >
            <Icon size={14} style={{ color: agent.color }} />
          </div>
          {!compact && (
            <div className="flex-1 min-w-0">
              <div className="text-[11px] text-white font-medium truncate">{agent.name}</div>
              <div className="text-[9px] text-slate-500 truncate">{agent.description}</div>
            </div>
          )}
        </div>
      </motion.button>
    );
  };

  return (
    <div className="h-full flex flex-col p-3 overflow-hidden" data-testid="agents-panel">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Users size={16} style={{ color: modeColor }} />
          <span className="font-rajdhani font-semibold text-sm tracking-wider" style={{ color: modeColor }}>
            AGENTS IA
          </span>
        </div>
        <button
          onClick={() => { setMultiAgentMode(!multiAgentMode); setSelectedAgents([]); }}
          className={`px-2 py-1 rounded text-[9px] font-semibold transition-colors flex items-center gap-1
            ${multiAgentMode ? 'bg-purple-500/20 text-purple-400' : 'bg-slate-800 text-slate-400'}`}
        >
          <Zap size={10} />
          Multi
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {/* Agent Selection */}
        {!multiAgentMode ? (
          <div className="space-y-2">
            <div className="text-[10px] text-slate-400 font-semibold">
              {selectedAgent ? 'AGENT SÉLECTIONNÉ' : 'CHOISIR UN AGENT'}
            </div>
            
            {selectedAgent ? (
              <div className="flex items-center gap-2">
                <AgentCard agent={selectedAgent} isSelected={true} onClick={() => {}} compact />
                <button
                  onClick={() => setSelectedAgent(null)}
                  className="text-[9px] text-slate-500 hover:text-white"
                >
                  Changer
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {agents.slice(0, 6).map(agent => (
                  <AgentCard
                    key={agent.id}
                    agent={agent}
                    isSelected={false}
                    onClick={() => { setSelectedAgent(agent); setConversation([]); }}
                  />
                ))}
              </div>
            )}
            
            {!selectedAgent && (
              <button
                onClick={() => { setSelectedAgent(null); setConversation([]); }}
                className="w-full py-2 rounded bg-gradient-to-r from-cyan-500/20 to-purple-500/20 
                  text-cyan-400 text-[10px] font-semibold hover:from-cyan-500/30 hover:to-purple-500/30"
              >
                Auto-délégation (E.V.E choisit)
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-[10px] text-slate-400 font-semibold">
              SÉLECTIONNER LES AGENTS ({selectedAgents.length})
            </div>
            
            <div className="flex flex-wrap gap-1">
              {agents.map(agent => {
                const Icon = agentIcons[agent.id] || Bot;
                const isSelected = selectedAgents.includes(agent.id);
                
                return (
                  <button
                    key={agent.id}
                    onClick={() => toggleAgentSelection(agent.id)}
                    className={`p-1.5 rounded-full transition-all
                      ${isSelected 
                        ? 'ring-2 ring-offset-1 ring-offset-slate-900' 
                        : 'opacity-50 hover:opacity-100'
                      }`}
                    style={{ 
                      backgroundColor: `${agent.color}${isSelected ? '40' : '20'}`,
                      ringColor: agent.color
                    }}
                    title={agent.name}
                  >
                    <Icon size={14} style={{ color: agent.color }} />
                  </button>
                );
              })}
            </div>
            
            {/* Collaboration Mode */}
            {selectedAgents.length > 1 && (
              <div className="flex gap-1">
                {[
                  { id: 'sequential', label: 'Séquentiel' },
                  { id: 'parallel', label: 'Parallèle' },
                  { id: 'debate', label: 'Débat' }
                ].map(m => (
                  <button
                    key={m.id}
                    onClick={() => setCollaborationMode(m.id)}
                    className={`flex-1 py-1 rounded text-[9px] font-semibold transition-colors
                      ${collaborationMode === m.id 
                        ? 'bg-purple-500/30 text-purple-400' 
                        : 'bg-slate-800 text-slate-500'}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Conversation */}
        <div className="flex-1 min-h-[200px] bg-slate-900/30 rounded p-2 space-y-2 overflow-y-auto">
          {conversation.length === 0 ? (
            <div className="h-full flex items-center justify-center text-[10px] text-slate-600">
              {selectedAgent 
                ? `Commencez une conversation avec ${selectedAgent.name}...`
                : multiAgentMode && selectedAgents.length > 1
                ? 'Lancez une tâche collaborative...'
                : 'Posez une question et E.V.E choisira le meilleur agent...'}
            </div>
          ) : (
            conversation.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${msg.role === 'user' ? 'ml-6' : 'mr-2'}`}
              >
                {msg.role === 'user' ? (
                  <div className="bg-cyan-500/20 rounded-lg p-2 text-[10px] text-white">
                    {msg.content}
                  </div>
                ) : msg.role === 'error' ? (
                  <div className="bg-red-500/20 rounded-lg p-2 text-[10px] text-red-400">
                    {msg.content}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] font-medium" style={{ color: msg.color || modeColor }}>
                        {msg.icon} {msg.agentName || msg.agent}
                      </span>
                      {msg.round && (
                        <span className="text-[8px] text-slate-500">Round {msg.round}</span>
                      )}
                      {msg.type === 'synthesis' && (
                        <span className="text-[8px] bg-purple-500/20 text-purple-400 px-1 rounded">Synthèse</span>
                      )}
                    </div>
                    <div className="bg-slate-800/50 rounded-lg p-2 text-[10px] text-white/80 whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  </div>
                )}
              </motion.div>
            ))
          )}
          
          {loading && (
            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <Loader2 size={12} className="animate-spin" />
              Les agents réfléchissent...
            </div>
          )}
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={e => setMessage(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder={
              multiAgentMode && selectedAgents.length > 1
                ? "Décrivez la tâche pour les agents..."
                : "Écrivez votre message..."
            }
            className="flex-1 bg-slate-900/50 border border-slate-700 rounded px-3 py-2
              text-[11px] text-white placeholder-slate-600 focus:border-cyan-500/50 focus:outline-none"
            disabled={loading}
          />
          <motion.button
            onClick={sendMessage}
            disabled={loading || !message.trim() || (multiAgentMode && selectedAgents.length < 2 && !selectedAgent)}
            className="px-3 bg-cyan-500/20 text-cyan-400 rounded disabled:opacity-50
              hover:bg-cyan-500/30 transition-colors"
            whileTap={{ scale: 0.95 }}
            data-testid="send-agent-message-btn"
          >
            <Send size={14} />
          </motion.button>
        </div>
      </div>
    </div>
  );
};

export default AgentsPanel;
