/**
 * MemoryPanel - RAG Memory System Interface
 * Store and recall memories, view user profile
 */
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Brain, Plus, Search, Trash2, Star, Tag, Clock, User, RefreshCw
} from 'lucide-react';
import { getModeColor } from './ModeSwitch';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

export const MemoryPanel = ({ mode = 'General' }) => {
  const modeColor = getModeColor(mode);
  const [memories, setMemories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('memories');
  
  // New memory form
  const [newMemory, setNewMemory] = useState({
    category: 'fact',
    content: '',
    keywords: '',
    importance: 5
  });
  
  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);

  useEffect(() => {
    loadMemories();
    loadProfile();
  }, []);

  const loadMemories = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/memory/all?user_id=default&limit=50`);
      const data = await response.json();
      setMemories(data.memories || []);
    } catch (err) {
      console.error('Failed to load memories:', err);
    }
    setLoading(false);
  };

  const loadProfile = async () => {
    try {
      const response = await fetch(`${API_URL}/api/memory/profile/default`);
      const data = await response.json();
      setProfile(data);
    } catch (err) {
      console.error('Failed to load profile:', err);
    }
  };

  const storeMemory = async () => {
    if (!newMemory.content) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/memory/store?user_id=default`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: newMemory.category,
          content: newMemory.content,
          keywords: newMemory.keywords.split(',').map(k => k.trim()).filter(Boolean),
          importance: newMemory.importance
        })
      });
      const data = await response.json();
      
      if (data.success) {
        setNewMemory({ category: 'fact', content: '', keywords: '', importance: 5 });
        loadMemories();
      }
    } catch (err) {
      console.error('Failed to store memory:', err);
    }
    setLoading(false);
  };

  const deleteMemory = async (memoryId) => {
    try {
      await fetch(`${API_URL}/api/memory/${memoryId}`, { method: 'DELETE' });
      setMemories(prev => prev.filter(m => m.id !== memoryId));
    } catch (err) {
      console.error('Failed to delete memory:', err);
    }
  };

  const searchMemories = async () => {
    if (!searchQuery) {
      setSearchResults(null);
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(
        `${API_URL}/api/memory/recall?query=${encodeURIComponent(searchQuery)}&user_id=default&limit=10`
      );
      const data = await response.json();
      setSearchResults(data.memories || []);
    } catch (err) {
      console.error('Search failed:', err);
    }
    setLoading(false);
  };

  const updateProfile = async (updates) => {
    try {
      await fetch(`${API_URL}/api/memory/profile/default`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      loadProfile();
    } catch (err) {
      console.error('Failed to update profile:', err);
    }
  };

  const categories = [
    { value: 'fact', label: 'Fait', color: 'blue' },
    { value: 'preference', label: 'Préférence', color: 'purple' },
    { value: 'interest', label: 'Intérêt', color: 'green' },
    { value: 'task', label: 'Tâche', color: 'orange' },
    { value: 'conversation', label: 'Conversation', color: 'cyan' }
  ];

  const getCategoryColor = (cat) => {
    const found = categories.find(c => c.value === cat);
    return found?.color || 'slate';
  };

  const tabs = [
    { id: 'memories', label: 'Mémoires', icon: Brain },
    { id: 'profile', label: 'Profil', icon: User }
  ];

  return (
    <div className="h-full flex flex-col p-3 overflow-hidden" data-testid="memory-panel">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Brain size={16} style={{ color: modeColor }} />
          <span className="font-rajdhani font-semibold text-sm tracking-wider" style={{ color: modeColor }}>
            MÉMOIRE RAG
          </span>
        </div>
        <button
          onClick={loadMemories}
          className="p-1 text-slate-400 hover:text-white"
          disabled={loading}
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-3">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-1.5 px-2 rounded text-[10px] font-semibold tracking-wider
              flex items-center justify-center gap-1 transition-colors
              ${activeTab === tab.id 
                ? 'bg-indigo-500/20 text-indigo-400' 
                : 'bg-slate-800/50 text-slate-500 hover:text-slate-300'
              }`}
          >
            <tab.icon size={10} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {activeTab === 'memories' && (
          <>
            {/* Search */}
            <div className="flex gap-1">
              <div className="relative flex-1">
                <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && searchMemories()}
                  placeholder="Rechercher dans la mémoire..."
                  className="w-full bg-slate-900/50 border border-slate-700 rounded pl-7 pr-2 py-1.5
                    text-[11px] text-white placeholder-slate-600 focus:border-indigo-500/50 focus:outline-none"
                />
              </div>
              <motion.button
                onClick={searchMemories}
                className="px-3 bg-indigo-500/20 text-indigo-400 rounded hover:bg-indigo-500/30"
                whileTap={{ scale: 0.95 }}
              >
                <Search size={12} />
              </motion.button>
            </div>

            {/* Search Results */}
            {searchResults && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-indigo-500/10 border border-indigo-500/30 rounded p-2 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-indigo-400 font-semibold">
                    {searchResults.length} résultats
                  </span>
                  <button
                    onClick={() => setSearchResults(null)}
                    className="text-[9px] text-slate-500 hover:text-white"
                  >
                    Fermer
                  </button>
                </div>
                {searchResults.map(mem => (
                  <div key={mem.id} className="bg-slate-800/50 rounded p-2">
                    <div className="text-[10px] text-white">{mem.content}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-[8px] px-1 py-0.5 rounded bg-${getCategoryColor(mem.category)}-500/20 text-${getCategoryColor(mem.category)}-400`}>
                        {mem.category}
                      </span>
                      <span className="text-[8px] text-slate-500">
                        Accès: {mem.access_count}x
                      </span>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {/* Add Memory */}
            <div className="bg-slate-800/30 rounded p-2 space-y-2">
              <div className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                <Plus size={10} />
                AJOUTER UN SOUVENIR
              </div>
              
              <div className="flex gap-1 flex-wrap">
                {categories.map(cat => (
                  <button
                    key={cat.value}
                    onClick={() => setNewMemory(prev => ({ ...prev, category: cat.value }))}
                    className={`px-2 py-0.5 rounded text-[9px] font-medium transition-colors
                      ${newMemory.category === cat.value 
                        ? `bg-${cat.color}-500/30 text-${cat.color}-400` 
                        : 'bg-slate-800 text-slate-500'}`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              
              <textarea
                value={newMemory.content}
                onChange={e => setNewMemory(prev => ({ ...prev, content: e.target.value }))}
                placeholder="Ce que vous voulez que E.V.E retienne..."
                rows={2}
                className="w-full bg-slate-900/50 border border-slate-700 rounded px-2 py-1.5
                  text-[11px] text-white placeholder-slate-600 focus:border-indigo-500/50 focus:outline-none resize-none"
              />
              
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMemory.keywords}
                  onChange={e => setNewMemory(prev => ({ ...prev, keywords: e.target.value }))}
                  placeholder="Mots-clés (séparés par ,)"
                  className="flex-1 bg-slate-900/50 border border-slate-700 rounded px-2 py-1
                    text-[10px] text-white placeholder-slate-600 focus:border-indigo-500/50 focus:outline-none"
                />
                <div className="flex items-center gap-1">
                  <Star size={10} className="text-amber-500" />
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={newMemory.importance}
                    onChange={e => setNewMemory(prev => ({ ...prev, importance: parseInt(e.target.value) }))}
                    className="w-16 h-1"
                  />
                  <span className="text-[9px] text-amber-400 w-4">{newMemory.importance}</span>
                </div>
              </div>
              
              <motion.button
                onClick={storeMemory}
                disabled={loading || !newMemory.content}
                className="w-full py-1.5 rounded text-[10px] font-semibold
                  bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30 disabled:opacity-50"
                whileTap={{ scale: 0.98 }}
              >
                ENREGISTRER
              </motion.button>
            </div>

            {/* Memory List */}
            <div className="space-y-2">
              <div className="text-[10px] text-slate-400 font-semibold">
                SOUVENIRS ({memories.length})
              </div>
              
              {memories.length === 0 ? (
                <div className="text-center py-4 text-[10px] text-slate-600">
                  Aucun souvenir stocké
                </div>
              ) : (
                memories.slice(0, 10).map(mem => (
                  <motion.div
                    key={mem.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-slate-800/30 rounded p-2 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] text-white/90 line-clamp-2">{mem.content}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-[8px] px-1 py-0.5 rounded bg-${getCategoryColor(mem.category)}-500/20 text-${getCategoryColor(mem.category)}-400`}>
                            {mem.category}
                          </span>
                          {mem.keywords?.length > 0 && (
                            <div className="flex items-center gap-0.5">
                              <Tag size={8} className="text-slate-500" />
                              <span className="text-[8px] text-slate-500 truncate max-w-[80px]">
                                {mem.keywords.slice(0, 2).join(', ')}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-0.5">
                            <Star size={8} className="text-amber-500" />
                            <span className="text-[8px] text-amber-400">{mem.importance}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteMemory(mem.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-300 transition-opacity"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </>
        )}

        {activeTab === 'profile' && profile && (
          <div className="space-y-3">
            {/* Name */}
            <div className="bg-slate-800/30 rounded p-2 space-y-2">
              <div className="text-[10px] text-slate-400 font-semibold">NOM</div>
              <input
                type="text"
                value={profile.name || ''}
                onChange={e => setProfile(prev => ({ ...prev, name: e.target.value }))}
                onBlur={() => updateProfile({ name: profile.name })}
                placeholder="Votre nom..."
                className="w-full bg-slate-900/50 border border-slate-700 rounded px-2 py-1.5
                  text-[11px] text-white placeholder-slate-600 focus:border-indigo-500/50 focus:outline-none"
              />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-800/30 rounded p-2 text-center">
                <div className="text-lg font-bold text-indigo-400">{memories.length}</div>
                <div className="text-[9px] text-slate-500">Souvenirs</div>
              </div>
              <div className="bg-slate-800/30 rounded p-2 text-center">
                <div className="text-lg font-bold text-purple-400">
                  {Object.keys(profile.preferences || {}).length}
                </div>
                <div className="text-[9px] text-slate-500">Préférences</div>
              </div>
            </div>

            {/* Interests */}
            {profile.interests?.length > 0 && (
              <div className="bg-slate-800/30 rounded p-2 space-y-2">
                <div className="text-[10px] text-slate-400 font-semibold">INTÉRÊTS DÉTECTÉS</div>
                <div className="flex flex-wrap gap-1">
                  {profile.interests.map((interest, i) => (
                    <span key={i} className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-[9px]">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Facts */}
            {profile.facts?.length > 0 && (
              <div className="bg-slate-800/30 rounded p-2 space-y-2">
                <div className="text-[10px] text-slate-400 font-semibold">FAITS CONNUS</div>
                <div className="space-y-1">
                  {profile.facts.map((fact, i) => (
                    <div key={i} className="text-[10px] text-white/80 flex items-start gap-1">
                      <span className="text-blue-400">•</span>
                      {fact}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-[9px] text-slate-600 text-center">
              <Clock size={10} className="inline mr-1" />
              Dernière mise à jour: {profile.last_updated ? new Date(profile.last_updated).toLocaleDateString('fr-FR') : 'N/A'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MemoryPanel;
