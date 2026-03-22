/**
 * HackerPanel - Security & Crypto Tools
 * Password generation, hashing, URL analysis
 */
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, Lock, Key, Hash, Link, Eye, EyeOff, Copy, Check,
  RefreshCw, AlertTriangle, CheckCircle
} from 'lucide-react';
import { getModeColor } from './ModeSwitch';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

export const HackerPanel = ({ mode = 'General' }) => {
  const modeColor = getModeColor(mode);
  const [activeTab, setActiveTab] = useState('password');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  
  // Password generator state
  const [pwdLength, setPwdLength] = useState(16);
  const [pwdOptions, setPwdOptions] = useState({
    uppercase: true,
    lowercase: true,
    digits: true,
    special: true
  });
  
  // Password analyzer state
  const [analyzePassword, setAnalyzePassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Hash state
  const [hashText, setHashText] = useState('');
  const [hashAlgo, setHashAlgo] = useState('sha256');
  
  // URL analyzer state
  const [analyzeUrl, setAnalyzeUrl] = useState('');

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generatePassword = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/hacker/password/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          length: pwdLength,
          ...pwdOptions
        })
      });
      const data = await response.json();
      setResult({ type: 'password', data });
    } catch (err) {
      setResult({ type: 'error', message: err.message });
    }
    setLoading(false);
  };

  const analyzePasswordStrength = async () => {
    if (!analyzePassword) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/hacker/password/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: analyzePassword })
      });
      const data = await response.json();
      setResult({ type: 'analysis', data });
    } catch (err) {
      setResult({ type: 'error', message: err.message });
    }
    setLoading(false);
  };

  const generateHash = async () => {
    if (!hashText) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/hacker/hash/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: hashText, algorithm: hashAlgo })
      });
      const data = await response.json();
      setResult({ type: 'hash', data });
    } catch (err) {
      setResult({ type: 'error', message: err.message });
    }
    setLoading(false);
  };

  const analyzeUrlSecurity = async () => {
    if (!analyzeUrl) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/hacker/analyze/url?url=${encodeURIComponent(analyzeUrl)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      setResult({ type: 'url', data });
    } catch (err) {
      setResult({ type: 'error', message: err.message });
    }
    setLoading(false);
  };

  const tabs = [
    { id: 'password', label: 'Mot de passe', icon: Key },
    { id: 'hash', label: 'Hash', icon: Hash },
    { id: 'url', label: 'URL', icon: Link }
  ];

  return (
    <div className="h-full flex flex-col p-3 overflow-hidden" data-testid="hacker-panel">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <Shield size={16} style={{ color: modeColor }} />
        <span className="font-rajdhani font-semibold text-sm tracking-wider" style={{ color: modeColor }}>
          OUTILS SÉCURITÉ
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-3">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setResult(null); }}
            className={`flex-1 py-1.5 px-2 rounded text-[10px] font-semibold tracking-wider
              flex items-center justify-center gap-1 transition-colors
              ${activeTab === tab.id 
                ? 'bg-cyan-500/20 text-cyan-400' 
                : 'bg-slate-800/50 text-slate-500 hover:text-slate-300'
              }`}
            data-testid={`hacker-tab-${tab.id}`}
          >
            <tab.icon size={10} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {/* Password Tab */}
        {activeTab === 'password' && (
          <div className="space-y-3">
            {/* Generator */}
            <div className="bg-slate-800/30 rounded p-2 space-y-2">
              <div className="text-[10px] text-slate-400 font-semibold">GÉNÉRATEUR</div>
              
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-500">Longueur:</span>
                <input
                  type="range"
                  min="8"
                  max="64"
                  value={pwdLength}
                  onChange={e => setPwdLength(parseInt(e.target.value))}
                  className="flex-1 h-1 bg-slate-700 rounded appearance-none cursor-pointer"
                />
                <span className="text-[10px] text-cyan-400 w-6">{pwdLength}</span>
              </div>
              
              <div className="grid grid-cols-2 gap-1">
                {Object.entries(pwdOptions).map(([key, value]) => (
                  <label key={key} className="flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={value}
                      onChange={e => setPwdOptions(prev => ({ ...prev, [key]: e.target.checked }))}
                      className="w-3 h-3 rounded border-slate-600"
                    />
                    {key === 'uppercase' ? 'A-Z' : key === 'lowercase' ? 'a-z' : key === 'digits' ? '0-9' : '!@#'}
                  </label>
                ))}
              </div>
              
              <motion.button
                onClick={generatePassword}
                disabled={loading}
                className="w-full py-1.5 rounded text-[10px] font-semibold tracking-wider
                  bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition-colors
                  disabled:opacity-50 flex items-center justify-center gap-1"
                whileTap={{ scale: 0.98 }}
                data-testid="generate-password-btn"
              >
                <RefreshCw size={10} className={loading ? 'animate-spin' : ''} />
                GÉNÉRER
              </motion.button>
            </div>

            {/* Analyzer */}
            <div className="bg-slate-800/30 rounded p-2 space-y-2">
              <div className="text-[10px] text-slate-400 font-semibold">ANALYSEUR</div>
              
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={analyzePassword}
                  onChange={e => setAnalyzePassword(e.target.value)}
                  placeholder="Entrez un mot de passe..."
                  className="w-full bg-slate-900/50 border border-slate-700 rounded px-2 py-1.5
                    text-[11px] text-white placeholder-slate-600 focus:border-cyan-500/50 focus:outline-none pr-8"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
              </div>
              
              <motion.button
                onClick={analyzePasswordStrength}
                disabled={loading || !analyzePassword}
                className="w-full py-1.5 rounded text-[10px] font-semibold tracking-wider
                  bg-orange-500/20 text-orange-400 hover:bg-orange-500/30 transition-colors
                  disabled:opacity-50"
                whileTap={{ scale: 0.98 }}
                data-testid="analyze-password-btn"
              >
                ANALYSER
              </motion.button>
            </div>
          </div>
        )}

        {/* Hash Tab */}
        {activeTab === 'hash' && (
          <div className="bg-slate-800/30 rounded p-2 space-y-2">
            <textarea
              value={hashText}
              onChange={e => setHashText(e.target.value)}
              placeholder="Texte à hasher..."
              rows={3}
              className="w-full bg-slate-900/50 border border-slate-700 rounded px-2 py-1.5
                text-[11px] text-white placeholder-slate-600 focus:border-cyan-500/50 focus:outline-none resize-none"
            />
            
            <div className="flex gap-1">
              {['md5', 'sha1', 'sha256', 'sha512'].map(algo => (
                <button
                  key={algo}
                  onClick={() => setHashAlgo(algo)}
                  className={`flex-1 py-1 rounded text-[9px] font-semibold uppercase tracking-wider transition-colors
                    ${hashAlgo === algo 
                      ? 'bg-purple-500/30 text-purple-400' 
                      : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                >
                  {algo}
                </button>
              ))}
            </div>
            
            <motion.button
              onClick={generateHash}
              disabled={loading || !hashText}
              className="w-full py-1.5 rounded text-[10px] font-semibold tracking-wider
                bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors
                disabled:opacity-50"
              whileTap={{ scale: 0.98 }}
              data-testid="generate-hash-btn"
            >
              GÉNÉRER HASH
            </motion.button>
          </div>
        )}

        {/* URL Tab */}
        {activeTab === 'url' && (
          <div className="bg-slate-800/30 rounded p-2 space-y-2">
            <input
              type="text"
              value={analyzeUrl}
              onChange={e => setAnalyzeUrl(e.target.value)}
              placeholder="https://example.com/..."
              className="w-full bg-slate-900/50 border border-slate-700 rounded px-2 py-1.5
                text-[11px] text-white placeholder-slate-600 focus:border-cyan-500/50 focus:outline-none"
            />
            
            <motion.button
              onClick={analyzeUrlSecurity}
              disabled={loading || !analyzeUrl}
              className="w-full py-1.5 rounded text-[10px] font-semibold tracking-wider
                bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors
                disabled:opacity-50"
              whileTap={{ scale: 0.98 }}
              data-testid="analyze-url-btn"
            >
              ANALYSER URL
            </motion.button>
          </div>
        )}

        {/* Results */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900/50 rounded p-2 space-y-2"
            data-testid="hacker-result"
          >
            {result.type === 'password' && result.data && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">MOT DE PASSE</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded
                    ${result.data.strength === 'Fort' ? 'bg-green-500/20 text-green-400' : 
                      result.data.strength === 'Moyen' ? 'bg-yellow-500/20 text-yellow-400' : 
                      'bg-red-500/20 text-red-400'}`}>
                    {result.data.strength}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-slate-800 rounded p-2">
                  <code className="flex-1 text-[10px] text-cyan-400 font-mono break-all">
                    {result.data.password}
                  </code>
                  <button
                    onClick={() => copyToClipboard(result.data.password)}
                    className="text-slate-400 hover:text-white"
                  >
                    {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                  </button>
                </div>
                <div className="text-[9px] text-slate-500">
                  Entropie: {result.data.entropy_bits} bits
                </div>
              </>
            )}

            {result.type === 'analysis' && result.data && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">ANALYSE</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded
                    ${result.data.color === 'green' ? 'bg-green-500/20 text-green-400' : 
                      result.data.color === 'yellow' ? 'bg-yellow-500/20 text-yellow-400' : 
                      result.data.color === 'orange' ? 'bg-orange-500/20 text-orange-400' :
                      'bg-red-500/20 text-red-400'}`}>
                    {result.data.strength} ({result.data.score})
                  </span>
                </div>
                <div className="text-[9px] text-slate-400">
                  Temps de crack: <span className="text-cyan-400">{result.data.crack_time_estimate}</span>
                </div>
                <div className="space-y-1">
                  {result.data.recommendations?.filter(Boolean).map((rec, i) => (
                    <div key={i} className="flex items-center gap-1 text-[9px] text-orange-400">
                      <AlertTriangle size={8} />
                      {rec}
                    </div>
                  ))}
                </div>
              </>
            )}

            {result.type === 'hash' && result.data && (
              <>
                <div className="text-[10px] text-slate-400">
                  HASH ({result.data.algorithm.toUpperCase()})
                </div>
                <div className="flex items-center gap-2 bg-slate-800 rounded p-2">
                  <code className="flex-1 text-[9px] text-purple-400 font-mono break-all">
                    {result.data.hash}
                  </code>
                  <button
                    onClick={() => copyToClipboard(result.data.hash)}
                    className="text-slate-400 hover:text-white"
                  >
                    {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                  </button>
                </div>
              </>
            )}

            {result.type === 'url' && result.data && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">RISQUE</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded
                    ${result.data.color === 'green' ? 'bg-green-500/20 text-green-400' : 
                      result.data.color === 'yellow' ? 'bg-yellow-500/20 text-yellow-400' : 
                      'bg-red-500/20 text-red-400'}`}>
                    {result.data.risk_level} ({result.data.risk_score})
                  </span>
                </div>
                <div className="text-[9px] text-slate-500">
                  Domaine: <span className="text-white">{result.data.parsed?.domain}</span>
                </div>
                <div className="space-y-1">
                  {result.data.warnings?.filter(Boolean).map((warn, i) => (
                    <div key={i} className="flex items-center gap-1 text-[9px] text-red-400">
                      <AlertTriangle size={8} />
                      {warn}
                    </div>
                  ))}
                  {result.data.security_checks?.has_https && (
                    <div className="flex items-center gap-1 text-[9px] text-green-400">
                      <CheckCircle size={8} />
                      HTTPS sécurisé
                    </div>
                  )}
                </div>
              </>
            )}

            {result.type === 'error' && (
              <div className="text-[10px] text-red-400">
                Erreur: {result.message}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default HackerPanel;
