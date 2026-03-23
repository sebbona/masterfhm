import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Slider } from '../components/ui/slider';
import { Switch } from '../components/ui/switch';
import { Settings, RotateCcw, Sparkles, Layers, Move, X, Mic, Music, Volume2, Square } from 'lucide-react';

const COLOR_PRESETS = [
  { name: 'Cyan', value: '#00F3FF' },
  { name: 'Emerald', value: '#05FFA1' },
  { name: 'Violet', value: '#A855F7' },
  { name: 'Rose', value: '#FF2A6D' },
  { name: 'Gold', value: '#FFB800' },
  { name: 'Ice', value: '#60A5FA' },
];

export const ControlPanel = ({ settings, onChange, audio }) => {
  const [isOpen, setIsOpen] = useState(false);

  const update = (key, value) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <>
      {/* Toggle Button - Fixed position with high z-index */}
      <button
        data-testid="toggle-controls-btn"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-[130px] left-1/2 translate-x-[180px] z-[100] w-10 h-10 rounded-full flex items-center justify-center
          backdrop-blur-xl bg-black/70 border border-cyan-500/30 text-cyan-400
          hover:border-cyan-400/60 hover:shadow-[0_0_15px_rgba(0,243,255,0.3)]
          transition-all duration-300"
      >
        {isOpen ? <X size={16} /> : <Settings size={16} />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-testid="control-panel"
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-[180px] left-1/2 translate-x-[50px] z-[99] w-64
              backdrop-blur-xl bg-black/90 border border-cyan-500/30
              rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]
              overflow-hidden max-h-[55vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="px-5 pt-5 pb-3 border-b border-white/[0.06]">
              <h2
                data-testid="panel-title"
                className="font-orbitron text-xs font-bold tracking-[0.2em] text-cyan-400 uppercase"
              >
                Controls
              </h2>
            </div>

            {/* Controls */}
            <div className="px-5 py-4 space-y-5">
              {/* Rotation Speed */}
              <ControlItem
                icon={<RotateCcw size={14} />}
                label="Rotation"
                value={settings.rotationSpeed.toFixed(2)}
                testId="rotation-speed"
              >
                <Slider
                  data-testid="rotation-speed-slider"
                  value={[settings.rotationSpeed]}
                  onValueChange={(v) => update('rotationSpeed', v[0])}
                  min={0}
                  max={2}
                  step={0.05}
                  className="slider-cyan"
                />
              </ControlItem>

              {/* Glow Intensity */}
              <ControlItem
                icon={<Sparkles size={14} />}
                label="Glow"
                value={settings.glowIntensity.toFixed(1)}
                testId="glow-intensity"
              >
                <Slider
                  data-testid="glow-intensity-slider"
                  value={[settings.glowIntensity]}
                  onValueChange={(v) => update('glowIntensity', v[0])}
                  min={0.2}
                  max={3}
                  step={0.1}
                  className="slider-cyan"
                />
              </ControlItem>

              {/* Displacement */}
              <ControlItem
                icon={<Move size={14} />}
                label="Distortion"
                value={settings.displacementScale.toFixed(2)}
                testId="displacement"
              >
                <Slider
                  data-testid="displacement-slider"
                  value={[settings.displacementScale]}
                  onValueChange={(v) => update('displacementScale', v[0])}
                  min={0}
                  max={0.5}
                  step={0.01}
                  className="slider-cyan"
                />
              </ControlItem>

              {/* Particle Count */}
              <ControlItem
                icon={<Sparkles size={14} />}
                label="Particles"
                value={settings.particleCount}
                testId="particle-count"
              >
                <Slider
                  data-testid="particle-count-slider"
                  value={[settings.particleCount]}
                  onValueChange={(v) => update('particleCount', Math.round(v[0]))}
                  min={50}
                  max={800}
                  step={50}
                  className="slider-cyan"
                />
              </ControlItem>

              {/* Wireframe Toggle */}
              <div className="flex items-center justify-between" data-testid="wireframe-toggle-row">
                <div className="flex items-center gap-2 text-white/60">
                  <Layers size={14} />
                  <span className="font-rajdhani text-sm font-medium tracking-wide">Wireframe</span>
                </div>
                <Switch
                  data-testid="wireframe-toggle"
                  checked={settings.wireframe}
                  onCheckedChange={(v) => update('wireframe', v)}
                  className="data-[state=checked]:bg-cyan-500"
                />
              </div>

              {/* Color Presets */}
              <div data-testid="color-presets">
                <span className="font-rajdhani text-xs font-medium tracking-wide text-white/40 uppercase block mb-2">
                  Color
                </span>
                <div className="flex gap-2 flex-wrap">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      data-testid={`color-preset-${preset.name.toLowerCase()}`}
                      onClick={() => update('color', preset.value)}
                      className={`w-7 h-7 rounded-full border-2 transition-all duration-200 hover:scale-110
                        ${settings.color === preset.value
                          ? 'border-white shadow-[0_0_10px_rgba(255,255,255,0.3)] scale-110'
                          : 'border-white/10 hover:border-white/30'
                        }`}
                      style={{ backgroundColor: preset.value }}
                      title={preset.name}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Audio Reactivity Section */}
            {audio && (
              <div className="px-5 py-4 border-t border-white/[0.06] space-y-3" data-testid="audio-section">
                <span className="font-rajdhani text-xs font-medium tracking-wide text-white/40 uppercase block">
                  Audio Reactivity
                </span>

                {/* Mic / File buttons */}
                <div className="flex gap-2">
                  <button
                    data-testid="audio-mic-btn"
                    onClick={audio.isActive && audio.source === 'mic' ? audio.stopAll : audio.startMic}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-rajdhani font-medium tracking-wide transition-all duration-200
                      ${audio.source === 'mic'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-400/40 shadow-[0_0_10px_rgba(0,243,255,0.15)]'
                        : 'bg-white/[0.04] text-white/40 border border-white/[0.08] hover:border-white/20 hover:text-white/60'}`}
                  >
                    <Mic size={13} />
                    {audio.source === 'mic' ? 'ACTIVE' : 'MIC'}
                  </button>

                  <label
                    data-testid="audio-file-btn"
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-rajdhani font-medium tracking-wide cursor-pointer transition-all duration-200
                      ${audio.source === 'file'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-400/40 shadow-[0_0_10px_rgba(0,243,255,0.15)]'
                        : 'bg-white/[0.04] text-white/40 border border-white/[0.08] hover:border-white/20 hover:text-white/60'}`}
                  >
                    <Music size={13} />
                    {audio.source === 'file' ? 'PLAYING' : 'FILE'}
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files[0]) audio.startFile(e.target.files[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {/* File name */}
                {audio.fileName && (
                  <p className="font-mono text-[10px] text-cyan-400/40 truncate">
                    {audio.fileName}
                  </p>
                )}

                {/* Stop button */}
                {audio.isActive && (
                  <button
                    data-testid="audio-stop-btn"
                    onClick={audio.stopAll}
                    className="w-full py-1.5 rounded-lg text-xs font-rajdhani font-medium tracking-wide
                      bg-red-500/10 text-red-400/80 border border-red-400/20 hover:border-red-400/40 transition-all duration-200
                      flex items-center justify-center gap-1.5"
                  >
                    <Square size={11} />
                    STOP
                  </button>
                )}

                {/* Sensitivity slider */}
                <ControlItem
                  icon={<Volume2 size={14} />}
                  label="Sensitivity"
                  value={audio.sensitivity.toFixed(1)}
                  testId="audio-sensitivity"
                >
                  <Slider
                    data-testid="audio-sensitivity-slider"
                    value={[audio.sensitivity]}
                    onValueChange={(v) => audio.setSensitivity(v[0])}
                    min={0.5}
                    max={3}
                    step={0.1}
                    className="slider-cyan"
                  />
                </ControlItem>
              </div>
            )}

            {/* Footer */}
            <div className="px-5 py-3 border-t border-white/[0.06]">
              <p className="font-mono text-[10px] text-white/20 tracking-wider">
                HOLOGRAPHIC AVATAR v1.0
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

function ControlItem({ icon, label, value, children, testId }) {
  return (
    <div data-testid={`control-${testId}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-white/60">
          {icon}
          <span className="font-rajdhani text-sm font-medium tracking-wide">{label}</span>
        </div>
        <span className="font-mono text-xs text-cyan-400/70">{value}</span>
      </div>
      {children}
    </div>
  );
}

export default ControlPanel;
