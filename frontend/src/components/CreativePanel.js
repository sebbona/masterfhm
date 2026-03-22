/**
 * CreativePanel - AI Image Generation with DALL-E 3
 * Generate images, enhance prompts, use templates
 */
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Palette, Wand2, Image, Sparkles, Download, Copy, Check, Loader2,
  LayoutTemplate, Maximize2, X
} from 'lucide-react';
import { getModeColor } from './ModeSwitch';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

export const CreativePanel = ({ mode = 'General' }) => {
  const modeColor = getModeColor(mode);
  const [loading, setLoading] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [enhancedPrompt, setEnhancedPrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  
  // Generation options
  const [style, setStyle] = useState('vivid');
  const [size, setSize] = useState('1024x1024');
  const [quality, setQuality] = useState('standard');
  const [enhanceStyle, setEnhanceStyle] = useState('detailed');

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const response = await fetch(`${API_URL}/api/creative/templates`);
      const data = await response.json();
      setTemplates(data.templates || []);
    } catch (err) {
      console.error('Failed to load templates:', err);
    }
  };

  const enhancePrompt = async () => {
    if (!prompt) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/creative/enhance-prompt?prompt=${encodeURIComponent(prompt)}&style=${enhanceStyle}`, {
        method: 'POST'
      });
      const data = await response.json();
      setEnhancedPrompt(data.enhanced || prompt);
    } catch (err) {
      console.error('Enhance failed:', err);
    }
    setLoading(false);
  };

  const generateImage = async () => {
    const finalPrompt = enhancedPrompt || prompt;
    if (!finalPrompt) return;
    
    setLoading(true);
    setGeneratedImage(null);
    
    try {
      const response = await fetch(`${API_URL}/api/creative/generate-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: finalPrompt,
          style,
          size,
          quality
        })
      });
      const data = await response.json();
      
      if (data.success && data.images?.length > 0) {
        setGeneratedImage({
          url: data.images[0],
          revisedPrompt: data.revised_prompt
        });
      } else {
        console.error('Generation failed:', data.error);
      }
    } catch (err) {
      console.error('Generation error:', err);
    }
    setLoading(false);
  };

  const applyTemplate = (template) => {
    setPrompt(template.prompt);
    setStyle(template.style || 'vivid');
    setShowTemplates(false);
  };

  const copyPrompt = () => {
    navigator.clipboard.writeText(enhancedPrompt || prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadImage = async () => {
    if (!generatedImage?.url) return;
    
    try {
      const response = await fetch(generatedImage.url);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `eve-creative-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
      // Fallback: open in new tab
      window.open(generatedImage.url, '_blank');
    }
  };

  const sizes = [
    { value: '1024x1024', label: 'Carré' },
    { value: '1792x1024', label: 'Paysage' },
    { value: '1024x1792', label: 'Portrait' }
  ];

  const enhanceStyles = [
    { value: 'detailed', label: 'Détaillé' },
    { value: 'artistic', label: 'Artistique' },
    { value: 'photorealistic', label: 'Photo' },
    { value: 'anime', label: 'Anime' },
    { value: 'cyberpunk', label: 'Cyberpunk' }
  ];

  return (
    <div className="h-full flex flex-col p-3 overflow-hidden" data-testid="creative-panel">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Palette size={16} style={{ color: modeColor }} />
          <span className="font-rajdhani font-semibold text-sm tracking-wider" style={{ color: modeColor }}>
            STUDIO CRÉATIF
          </span>
        </div>
        <button
          onClick={() => setShowTemplates(!showTemplates)}
          className={`p-1.5 rounded transition-colors ${showTemplates ? 'bg-pink-500/20 text-pink-400' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
        >
          <LayoutTemplate size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {/* Templates Panel */}
        {showTemplates && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="bg-slate-800/30 rounded p-2 space-y-2"
          >
            <div className="text-[10px] text-slate-400 font-semibold">TEMPLATES</div>
            <div className="grid grid-cols-2 gap-1">
              {templates.map((template, i) => (
                <button
                  key={i}
                  onClick={() => applyTemplate(template)}
                  className="text-left p-2 bg-slate-800/50 hover:bg-slate-700/50 rounded transition-colors"
                >
                  <div className="text-[10px] text-white font-medium">{template.name}</div>
                  <div className="text-[8px] text-slate-500 line-clamp-1">{template.prompt}</div>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Prompt Input */}
        <div className="bg-slate-800/30 rounded p-2 space-y-2">
          <div className="text-[10px] text-slate-400 font-semibold">PROMPT</div>
          <textarea
            value={prompt}
            onChange={e => { setPrompt(e.target.value); setEnhancedPrompt(''); }}
            placeholder="Décrivez l'image que vous souhaitez créer..."
            rows={3}
            className="w-full bg-slate-900/50 border border-slate-700 rounded px-2 py-1.5
              text-[11px] text-white placeholder-slate-600 focus:border-pink-500/50 focus:outline-none resize-none"
          />
          
          {/* Enhance Options */}
          <div className="flex items-center gap-2">
            <select
              value={enhanceStyle}
              onChange={e => setEnhanceStyle(e.target.value)}
              className="flex-1 bg-slate-900/50 border border-slate-700 rounded px-2 py-1
                text-[10px] text-white focus:border-pink-500/50 focus:outline-none"
            >
              {enhanceStyles.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <motion.button
              onClick={enhancePrompt}
              disabled={loading || !prompt}
              className="px-3 py-1 rounded text-[10px] font-semibold
                bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors
                disabled:opacity-50 flex items-center gap-1"
              whileTap={{ scale: 0.98 }}
            >
              <Wand2 size={10} />
              Améliorer
            </motion.button>
          </div>
        </div>

        {/* Enhanced Prompt */}
        {enhancedPrompt && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-purple-500/10 border border-purple-500/30 rounded p-2 space-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-purple-400 font-semibold">PROMPT AMÉLIORÉ</span>
              <button onClick={copyPrompt} className="text-purple-400 hover:text-purple-300">
                {copied ? <Check size={12} /> : <Copy size={12} />}
              </button>
            </div>
            <p className="text-[10px] text-white/80 leading-relaxed">{enhancedPrompt}</p>
          </motion.div>
        )}

        {/* Generation Options */}
        <div className="bg-slate-800/30 rounded p-2 space-y-2">
          <div className="text-[10px] text-slate-400 font-semibold">OPTIONS</div>
          
          <div className="grid grid-cols-3 gap-2">
            {/* Style */}
            <div>
              <div className="text-[9px] text-slate-500 mb-1">Style</div>
              <div className="flex gap-1">
                {['vivid', 'natural'].map(s => (
                  <button
                    key={s}
                    onClick={() => setStyle(s)}
                    className={`flex-1 py-1 rounded text-[8px] font-semibold transition-colors
                      ${style === s ? 'bg-pink-500/30 text-pink-400' : 'bg-slate-800 text-slate-500'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Quality */}
            <div>
              <div className="text-[9px] text-slate-500 mb-1">Qualité</div>
              <div className="flex gap-1">
                {['standard', 'hd'].map(q => (
                  <button
                    key={q}
                    onClick={() => setQuality(q)}
                    className={`flex-1 py-1 rounded text-[8px] font-semibold transition-colors
                      ${quality === q ? 'bg-pink-500/30 text-pink-400' : 'bg-slate-800 text-slate-500'}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Size */}
            <div>
              <div className="text-[9px] text-slate-500 mb-1">Format</div>
              <select
                value={size}
                onChange={e => setSize(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-700 rounded px-1 py-1
                  text-[9px] text-white focus:border-pink-500/50 focus:outline-none"
              >
                {sizes.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <motion.button
          onClick={generateImage}
          disabled={loading || (!prompt && !enhancedPrompt)}
          className="w-full py-2.5 rounded text-[11px] font-semibold tracking-wider
            bg-gradient-to-r from-pink-500/30 to-purple-500/30 text-pink-400 
            hover:from-pink-500/40 hover:to-purple-500/40 transition-all
            disabled:opacity-50 flex items-center justify-center gap-2"
          whileTap={{ scale: 0.98 }}
          data-testid="generate-image-btn"
        >
          {loading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              GÉNÉRATION EN COURS...
            </>
          ) : (
            <>
              <Sparkles size={14} />
              GÉNÉRER L'IMAGE
            </>
          )}
        </motion.button>

        {/* Generated Image */}
        {generatedImage && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-900/50 rounded overflow-hidden"
            data-testid="generated-image"
          >
            <div className="relative">
              <img
                src={generatedImage.url}
                alt="Generated"
                className="w-full h-auto"
                onClick={() => setFullscreen(true)}
              />
              <div className="absolute top-2 right-2 flex gap-1">
                <button
                  onClick={() => setFullscreen(true)}
                  className="p-1.5 bg-black/50 rounded hover:bg-black/70 text-white"
                >
                  <Maximize2 size={12} />
                </button>
                <button
                  onClick={downloadImage}
                  className="p-1.5 bg-black/50 rounded hover:bg-black/70 text-white"
                >
                  <Download size={12} />
                </button>
              </div>
            </div>
            {generatedImage.revisedPrompt && (
              <div className="p-2 border-t border-slate-700">
                <div className="text-[9px] text-slate-500">Prompt révisé:</div>
                <div className="text-[9px] text-white/70 line-clamp-2">{generatedImage.revisedPrompt}</div>
              </div>
            )}
          </motion.div>
        )}
      </div>

      {/* Fullscreen Modal */}
      {fullscreen && generatedImage && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setFullscreen(false)}
        >
          <button
            className="absolute top-4 right-4 p-2 bg-white/10 rounded-full text-white hover:bg-white/20"
            onClick={() => setFullscreen(false)}
          >
            <X size={20} />
          </button>
          <img
            src={generatedImage.url}
            alt="Generated fullscreen"
            className="max-w-full max-h-full object-contain"
            onClick={e => e.stopPropagation()}
          />
        </motion.div>
      )}
    </div>
  );
};

export default CreativePanel;
