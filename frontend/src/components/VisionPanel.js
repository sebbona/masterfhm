/**
 * E.V.E Vision Panel - Webcam capture and analysis
 */
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Camera, CameraOff, Eye, Loader2, X, Maximize2 } from 'lucide-react';
import { getModeColor } from './ModeSwitch';
import * as api from '../services/api';

export const VisionPanel = ({ mode, onAnalysis }) => {
  const [isActive, setIsActive] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState(null);
  const [error, setError] = useState(null);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  
  const modeColor = getModeColor(mode);

  // Start webcam
  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' }
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsActive(true);
    } catch (err) {
      console.error('Camera error:', err);
      setError('Impossible d\'accéder à la caméra. Vérifiez les permissions.');
    }
  }, []);

  // Stop webcam
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  }, []);

  // Capture and analyze frame
  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || isAnalyzing) return;

    try {
      setIsAnalyzing(true);
      setError(null);

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      // Set canvas size to video size
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Draw video frame to canvas
      ctx.drawImage(video, 0, 0);

      // Convert to base64
      const imageBase64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];

      // Send to API
      const result = await api.analyzeImage(
        imageBase64,
        "Décris ce que tu vois. Identifie les personnes, objets et actions.",
        mode
      );

      if (result.success) {
        setLastAnalysis(result.description);
        if (onAnalysis) {
          onAnalysis(result.description);
        }
      } else {
        setError(result.error || "Erreur d'analyse");
      }
    } catch (err) {
      console.error('Analysis error:', err);
      setError("Erreur lors de l'analyse");
    } finally {
      setIsAnalyzing(false);
    }
  }, [isAnalyzing, mode, onAnalysis]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div 
      className="h-full flex flex-col bg-black/50 backdrop-blur-xl border border-cyan-500/20 rounded-sm overflow-hidden"
      data-testid="vision-panel"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Eye size={14} style={{ color: modeColor }} />
          <span className="font-rajdhani text-sm font-semibold tracking-wider text-slate-300">
            VISION E.V.E
          </span>
        </div>
        <div className="flex items-center gap-2">
          {isActive && (
            <span className="flex items-center gap-1 text-[10px] font-mono text-green-400">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              LIVE
            </span>
          )}
        </div>
      </div>

      {/* Video Area */}
      <div className="flex-1 relative bg-black/80 flex items-center justify-center">
        {!isActive ? (
          <div className="text-center p-4">
            <Camera size={48} className="mx-auto text-slate-600 mb-3" />
            <p className="font-mono text-sm text-slate-500 mb-4">
              Caméra inactive
            </p>
            <motion.button
              onClick={startCamera}
              className="px-4 py-2 rounded-sm font-rajdhani font-semibold tracking-wider"
              style={{
                backgroundColor: `${modeColor}20`,
                borderColor: modeColor,
                borderWidth: '1px',
                color: modeColor
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              data-testid="start-camera-btn"
            >
              ACTIVER CAMÉRA
            </motion.button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="max-w-full max-h-full"
              style={{ transform: 'scaleX(-1)' }}
            />
            <canvas ref={canvasRef} className="hidden" />
            
            {/* Overlay controls */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
              <motion.button
                onClick={captureAndAnalyze}
                disabled={isAnalyzing}
                className="px-4 py-2 rounded-sm font-rajdhani font-semibold tracking-wider
                  disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: `${modeColor}30`,
                  borderColor: modeColor,
                  borderWidth: '1px',
                  color: modeColor
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                data-testid="analyze-btn"
              >
                {isAnalyzing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <span className="flex items-center gap-2">
                    <Eye size={14} />
                    ANALYSER
                  </span>
                )}
              </motion.button>
              
              <motion.button
                onClick={stopCamera}
                className="p-2 rounded-sm bg-red-500/20 border border-red-500/50 text-red-400"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                data-testid="stop-camera-btn"
              >
                <CameraOff size={16} />
              </motion.button>
            </div>

            {/* Analysis overlay */}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <div className="text-center">
                  <Loader2 
                    size={32} 
                    className="mx-auto animate-spin mb-2"
                    style={{ color: modeColor }}
                  />
                  <p className="font-mono text-sm" style={{ color: modeColor }}>
                    Analyse en cours...
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-2 bg-red-500/10 border-t border-red-500/30">
          <p className="font-mono text-xs text-red-400">{error}</p>
        </div>
      )}

      {/* Last Analysis */}
      {lastAnalysis && (
        <div className="px-4 py-3 border-t border-cyan-500/20 max-h-32 overflow-y-auto">
          <p className="font-mono text-xs text-slate-400 mb-1">Dernière analyse:</p>
          <p className="font-mono text-xs text-slate-300 leading-relaxed">
            {lastAnalysis.substring(0, 300)}
            {lastAnalysis.length > 300 && '...'}
          </p>
        </div>
      )}
    </div>
  );
};

export default VisionPanel;
