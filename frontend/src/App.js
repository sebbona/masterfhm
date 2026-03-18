import React, { useState, useRef, useEffect } from 'react';
import '@/App.css';
import { HolographicAvatar } from '@/components/HolographicAvatar';
import { ControlPanel } from '@/components/ControlPanel';
import { useAudioAnalyzer } from '@/hooks/useAudioAnalyzer';

/* Small frequency bars for HUD */
function AudioLevelBars({ audioDataRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const draw = () => {
      animId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const data = audioDataRef?.current;
      if (!data || !data.isActive) return;

      const bars = [data.bass, data.mid, data.treble, data.amplitude];
      const barW = 6;
      const gap = 2;

      bars.forEach((val, i) => {
        const h = Math.max(val * canvas.height, 1);
        const x = i * (barW + gap);
        ctx.fillStyle = `rgba(0, 243, 255, ${0.3 + val * 0.6})`;
        ctx.fillRect(x, canvas.height - h, barW, h);
      });
    };
    draw();
    return () => cancelAnimationFrame(animId);
  }, [audioDataRef]);

  return <canvas ref={canvasRef} width={32} height={16} style={{ display: 'inline-block', verticalAlign: 'middle' }} />;
}

function App() {
  const [settings, setSettings] = useState({
    rotationSpeed: 0.3,
    glowIntensity: 1.5,
    displacementScale: 0.15,
    particleCount: 300,
    color: '#00F3FF',
    wireframe: true,
  });

  const audioAnalyzer = useAudioAnalyzer();

  return (
    <div className="app-root" data-testid="app-root">
      {/* Background grid */}
      <div className="bg-grid" />
      <div className="bg-vignette" />

      {/* Title */}
      <div className="title-block" data-testid="title-block">
        <h1 className="font-orbitron text-xl sm:text-2xl font-bold tracking-[0.25em] text-cyan-400 uppercase">
          Holographic
        </h1>
        <p className="font-rajdhani text-sm text-white/30 tracking-widest mt-1">
          INTERACTIVE 3D AVATAR
        </p>
      </div>

      {/* Status HUD elements */}
      <div className="hud-bottom-left" data-testid="hud-status">
        <span className="font-mono text-[10px] text-cyan-400/30 tracking-wider">
          SYS.ONLINE
        </span>
        <span className="font-mono text-[10px] text-white/15 tracking-wider ml-4">
          WEBGL 2.0
        </span>
        {audioAnalyzer.isActive && (
          <span className="ml-4 flex items-center gap-2" data-testid="audio-hud-indicator">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-mono text-[10px] text-cyan-400/50 tracking-wider uppercase">
              {audioAnalyzer.source === 'mic' ? 'MIC' : 'AUDIO'}
            </span>
            <AudioLevelBars audioDataRef={audioAnalyzer.audioDataRef} />
          </span>
        )}
      </div>

      {/* Avatar */}
      <div className="avatar-viewport" data-testid="avatar-viewport">
        <HolographicAvatar
          size={1.5}
          color={settings.color}
          particleCount={settings.particleCount}
          rotationSpeed={settings.rotationSpeed}
          glowIntensity={settings.glowIntensity}
          displacementScale={settings.displacementScale}
          wireframe={settings.wireframe}
          audioDataRef={audioAnalyzer.audioDataRef}
        />
      </div>

      {/* Controls */}
      <ControlPanel settings={settings} onChange={setSettings} audio={audioAnalyzer} />

      {/* Scan line overlay */}
      <div className="scanlines" />
    </div>
  );
}

export default App;
