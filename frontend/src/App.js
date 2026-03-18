import React, { useState } from 'react';
import '@/App.css';
import { HolographicAvatar } from '@/components/HolographicAvatar';
import { ControlPanel } from '@/components/ControlPanel';

function App() {
  const [settings, setSettings] = useState({
    rotationSpeed: 0.3,
    glowIntensity: 1.5,
    displacementScale: 0.15,
    particleCount: 300,
    color: '#00F3FF',
    wireframe: true,
  });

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
        />
      </div>

      {/* Controls */}
      <ControlPanel settings={settings} onChange={setSettings} />

      {/* Scan line overlay */}
      <div className="scanlines" />
    </div>
  );
}

export default App;
