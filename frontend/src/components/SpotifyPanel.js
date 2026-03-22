/**
 * SpotifyPanel - Spotify Music Control
 * Play, pause, search, playlists
 */
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Music, Play, Pause, SkipForward, SkipBack, Volume2, VolumeX,
  Search, ListMusic, Shuffle, ExternalLink, AlertCircle, Loader2
} from 'lucide-react';
import { getModeColor } from './ModeSwitch';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

export const SpotifyPanel = ({ mode = 'General' }) => {
  const modeColor = getModeColor(mode);
  const [status, setStatus] = useState(null);
  const [nowPlaying, setNowPlaying] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [volume, setVolume] = useState(50);
  const [activeTab, setActiveTab] = useState('player');

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkNowPlaying, 5000);
    return () => clearInterval(interval);
  }, []);

  const checkStatus = async () => {
    try {
      const response = await fetch(`${API_URL}/api/spotify/status`);
      const data = await response.json();
      setStatus(data);
      
      if (data.connected) {
        checkNowPlaying();
        loadPlaylists();
      }
    } catch (err) {
      console.error('Status check failed:', err);
    }
  };

  const checkNowPlaying = async () => {
    try {
      const response = await fetch(`${API_URL}/api/spotify/now-playing`);
      const data = await response.json();
      setNowPlaying(data);
    } catch (err) {
      // Silently fail - user might not be connected
    }
  };

  const loadPlaylists = async () => {
    try {
      const response = await fetch(`${API_URL}/api/spotify/playlists?limit=10`);
      const data = await response.json();
      setPlaylists(data.playlists || []);
    } catch (err) {
      console.error('Failed to load playlists:', err);
    }
  };

  const play = async () => {
    setLoading(true);
    try {
      await fetch(`${API_URL}/api/spotify/play`, { method: 'POST' });
      setTimeout(checkNowPlaying, 500);
    } catch (err) {
      console.error('Play failed:', err);
    }
    setLoading(false);
  };

  const pause = async () => {
    setLoading(true);
    try {
      await fetch(`${API_URL}/api/spotify/pause`, { method: 'POST' });
      setTimeout(checkNowPlaying, 500);
    } catch (err) {
      console.error('Pause failed:', err);
    }
    setLoading(false);
  };

  const next = async () => {
    try {
      await fetch(`${API_URL}/api/spotify/next`, { method: 'POST' });
      setTimeout(checkNowPlaying, 500);
    } catch (err) {
      console.error('Next failed:', err);
    }
  };

  const previous = async () => {
    try {
      await fetch(`${API_URL}/api/spotify/previous`, { method: 'POST' });
      setTimeout(checkNowPlaying, 500);
    } catch (err) {
      console.error('Previous failed:', err);
    }
  };

  const setVolumeLevel = async (level) => {
    setVolume(level);
    try {
      await fetch(`${API_URL}/api/spotify/volume/${level}`, { method: 'POST' });
    } catch (err) {
      console.error('Volume set failed:', err);
    }
  };

  const searchSpotify = async () => {
    if (!searchQuery) return;
    setLoading(true);
    try {
      const response = await fetch(
        `${API_URL}/api/spotify/search?q=${encodeURIComponent(searchQuery)}&type=track&limit=10`
      );
      const data = await response.json();
      setSearchResults(data.results || []);
    } catch (err) {
      console.error('Search failed:', err);
    }
    setLoading(false);
  };

  const playTrack = async (uri) => {
    try {
      await fetch(`${API_URL}/api/spotify/play/track/${encodeURIComponent(uri)}`, { method: 'POST' });
      setTimeout(checkNowPlaying, 500);
    } catch (err) {
      console.error('Play track failed:', err);
    }
  };

  const playPlaylist = async (uri) => {
    try {
      await fetch(`${API_URL}/api/spotify/play/playlist/${encodeURIComponent(uri)}`, { method: 'POST' });
      setTimeout(checkNowPlaying, 500);
    } catch (err) {
      console.error('Play playlist failed:', err);
    }
  };

  const authorize = async () => {
    try {
      const response = await fetch(`${API_URL}/api/spotify/auth`);
      const data = await response.json();
      if (data.auth_url) {
        window.open(data.auth_url, '_blank');
      }
    } catch (err) {
      console.error('Auth failed:', err);
    }
  };

  // Format time mm:ss
  const formatTime = (ms) => {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const tabs = [
    { id: 'player', label: 'Lecteur', icon: Play },
    { id: 'search', label: 'Recherche', icon: Search },
    { id: 'playlists', label: 'Playlists', icon: ListMusic }
  ];

  // Not configured state
  if (status && !status.configured) {
    return (
      <div className="h-full flex flex-col p-3 items-center justify-center" data-testid="spotify-panel">
        <Music size={32} className="text-green-500 mb-3" />
        <div className="text-[11px] text-white font-medium mb-2">Spotify non configuré</div>
        <div className="text-[9px] text-slate-500 text-center mb-3">
          Ajoutez SPOTIFY_CLIENT_ID et<br />
          SPOTIFY_CLIENT_SECRET dans .env
        </div>
        <a
          href="https://developer.spotify.com/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[9px] text-green-400 hover:underline"
        >
          Créer une app Spotify
          <ExternalLink size={10} />
        </a>
      </div>
    );
  }

  // Not connected state
  if (status && !status.connected) {
    return (
      <div className="h-full flex flex-col p-3 items-center justify-center" data-testid="spotify-panel">
        <Music size={32} className="text-green-500 mb-3" />
        <div className="text-[11px] text-white font-medium mb-2">Connectez Spotify</div>
        <div className="text-[9px] text-slate-500 text-center mb-3">
          Autorisez E.V.E à contrôler<br />
          votre musique Spotify
        </div>
        <motion.button
          onClick={authorize}
          className="px-4 py-2 bg-green-500 text-black rounded-full text-[11px] font-semibold
            hover:bg-green-400 transition-colors"
          whileTap={{ scale: 0.95 }}
        >
          Se connecter à Spotify
        </motion.button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-3 overflow-hidden" data-testid="spotify-panel">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Music size={16} className="text-green-500" />
        <span className="font-rajdhani font-semibold text-sm tracking-wider text-green-500">
          SPOTIFY
        </span>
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
                ? 'bg-green-500/20 text-green-400' 
                : 'bg-slate-800/50 text-slate-500 hover:text-slate-300'
              }`}
          >
            <tab.icon size={10} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {/* Player Tab */}
        {activeTab === 'player' && (
          <>
            {/* Now Playing */}
            {nowPlaying?.playing && nowPlaying.track ? (
              <div className="bg-slate-800/30 rounded p-3 space-y-3">
                {/* Album Art */}
                {nowPlaying.track.album_art && (
                  <div className="flex justify-center">
                    <img
                      src={nowPlaying.track.album_art}
                      alt={nowPlaying.track.album}
                      className="w-32 h-32 rounded shadow-lg"
                    />
                  </div>
                )}
                
                {/* Track Info */}
                <div className="text-center">
                  <div className="text-[12px] text-white font-medium truncate">
                    {nowPlaying.track.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {nowPlaying.track.artists?.join(', ')}
                  </div>
                  <div className="text-[9px] text-slate-500 truncate">
                    {nowPlaying.track.album}
                  </div>
                </div>
                
                {/* Progress */}
                <div className="space-y-1">
                  <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 transition-all"
                      style={{
                        width: `${(nowPlaying.track.progress_ms / nowPlaying.track.duration_ms) * 100}%`
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[8px] text-slate-500">
                    <span>{formatTime(nowPlaying.track.progress_ms || 0)}</span>
                    <span>{formatTime(nowPlaying.track.duration_ms || 0)}</span>
                  </div>
                </div>
                
                {/* Controls */}
                <div className="flex items-center justify-center gap-4">
                  <button onClick={previous} className="text-slate-400 hover:text-white">
                    <SkipBack size={20} />
                  </button>
                  <motion.button
                    onClick={nowPlaying.playing ? pause : play}
                    className="w-12 h-12 rounded-full bg-green-500 text-black flex items-center justify-center
                      hover:bg-green-400 transition-colors"
                    whileTap={{ scale: 0.9 }}
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 size={24} className="animate-spin" />
                    ) : nowPlaying.playing ? (
                      <Pause size={24} />
                    ) : (
                      <Play size={24} className="ml-1" />
                    )}
                  </motion.button>
                  <button onClick={next} className="text-slate-400 hover:text-white">
                    <SkipForward size={20} />
                  </button>
                </div>
                
                {/* Volume */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setVolumeLevel(volume === 0 ? 50 : 0)}
                    className="text-slate-400 hover:text-white"
                  >
                    {volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volume}
                    onChange={e => setVolumeLevel(parseInt(e.target.value))}
                    className="flex-1 h-1 bg-slate-700 rounded appearance-none cursor-pointer"
                  />
                  <span className="text-[9px] text-slate-500 w-6">{volume}%</span>
                </div>
                
                {/* Device */}
                {nowPlaying.device && (
                  <div className="text-[9px] text-slate-500 text-center">
                    Appareil: {nowPlaying.device}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-800/30 rounded p-6 text-center">
                <Music size={32} className="mx-auto text-slate-600 mb-2" />
                <div className="text-[11px] text-slate-400">
                  {nowPlaying?.error || 'Rien en lecture'}
                </div>
                <div className="text-[9px] text-slate-600 mt-1">
                  Lancez de la musique sur Spotify
                </div>
              </div>
            )}
          </>
        )}

        {/* Search Tab */}
        {activeTab === 'search' && (
          <>
            <div className="flex gap-1">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && searchSpotify()}
                placeholder="Rechercher un titre, artiste..."
                className="flex-1 bg-slate-900/50 border border-slate-700 rounded px-3 py-2
                  text-[11px] text-white placeholder-slate-600 focus:border-green-500/50 focus:outline-none"
              />
              <motion.button
                onClick={searchSpotify}
                disabled={loading}
                className="px-3 bg-green-500/20 text-green-400 rounded hover:bg-green-500/30"
                whileTap={{ scale: 0.95 }}
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              </motion.button>
            </div>
            
            {searchResults.length > 0 && (
              <div className="space-y-1">
                {searchResults.map((track, i) => (
                  <motion.button
                    key={i}
                    onClick={() => playTrack(track.uri)}
                    className="w-full flex items-center gap-2 p-2 bg-slate-800/30 rounded
                      hover:bg-slate-800/50 transition-colors text-left"
                    whileTap={{ scale: 0.98 }}
                  >
                    <Play size={12} className="text-green-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] text-white truncate">{track.name}</div>
                      <div className="text-[9px] text-slate-500 truncate">
                        {track.artists?.join(', ')}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Playlists Tab */}
        {activeTab === 'playlists' && (
          <div className="space-y-1">
            {playlists.length === 0 ? (
              <div className="text-center py-4 text-[10px] text-slate-600">
                Aucune playlist trouvée
              </div>
            ) : (
              playlists.map((playlist, i) => (
                <motion.button
                  key={i}
                  onClick={() => playPlaylist(playlist.uri)}
                  className="w-full flex items-center gap-2 p-2 bg-slate-800/30 rounded
                    hover:bg-slate-800/50 transition-colors text-left"
                  whileTap={{ scale: 0.98 }}
                >
                  {playlist.image ? (
                    <img src={playlist.image} alt="" className="w-10 h-10 rounded" />
                  ) : (
                    <div className="w-10 h-10 rounded bg-slate-700 flex items-center justify-center">
                      <ListMusic size={16} className="text-slate-500" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] text-white truncate">{playlist.name}</div>
                    <div className="text-[9px] text-slate-500">
                      {playlist.tracks} titres
                    </div>
                  </div>
                  <Play size={12} className="text-green-500" />
                </motion.button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SpotifyPanel;
