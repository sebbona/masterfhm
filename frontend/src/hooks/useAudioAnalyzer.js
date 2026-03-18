import { useRef, useState, useCallback, useEffect } from 'react';

/**
 * useAudioAnalyzer - Analyzes audio from microphone or audio file
 * Returns frequency-band data (bass, mid, treble, amplitude) via a ref
 */
export function useAudioAnalyzer() {
  const [source, setSource] = useState(null); // 'mic' | 'file' | null
  const [isActive, setIsActive] = useState(false);
  const [sensitivity, setSensitivityState] = useState(1.5);
  const [fileName, setFileName] = useState('');

  const ctxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const streamRef = useRef(null);
  const audioElRef = useRef(null);
  const dataRef = useRef(null);
  const animRef = useRef(null);
  const sensRef = useRef(1.5);

  // Shared ref for real-time audio data (read by animation loops)
  const audioDataRef = useRef({
    amplitude: 0, bass: 0, mid: 0, treble: 0, isActive: false,
  });

  const setSensitivity = useCallback((val) => {
    setSensitivityState(val);
    sensRef.current = val;
  }, []);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctxRef.current.state === 'suspended') ctxRef.current.resume();
    return ctxRef.current;
  }, []);

  const makeAnalyser = useCallback((ctx) => {
    const a = ctx.createAnalyser();
    a.fftSize = 256;
    a.smoothingTimeConstant = 0.8;
    analyserRef.current = a;
    dataRef.current = new Uint8Array(a.frequencyBinCount);
    return a;
  }, []);

  const runAnalysis = useCallback(() => {
    const loop = () => {
      const a = analyserRef.current;
      const d = dataRef.current;
      if (!a || !d) return;

      a.getByteFrequencyData(d);
      const len = d.length;
      const bassEnd = Math.floor(len * 0.15);
      const midEnd = Math.floor(len * 0.5);

      let bass = 0, mid = 0, treble = 0, total = 0;
      for (let i = 0; i < len; i++) {
        total += d[i];
        if (i < bassEnd) bass += d[i];
        else if (i < midEnd) mid += d[i];
        else treble += d[i];
      }

      const s = sensRef.current;
      audioDataRef.current = {
        amplitude: Math.min((total / len / 255) * s, 1),
        bass: Math.min((bass / Math.max(bassEnd, 1) / 255) * s, 1),
        mid: Math.min((mid / Math.max(midEnd - bassEnd, 1) / 255) * s, 1),
        treble: Math.min((treble / Math.max(len - midEnd, 1) / 255) * s, 1),
        isActive: true,
      };

      animRef.current = requestAnimationFrame(loop);
    };
    loop();
  }, []);

  const stopAll = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.disconnect(); } catch (e) { /* ignore */ }
      sourceNodeRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    audioDataRef.current = { amplitude: 0, bass: 0, mid: 0, treble: 0, isActive: false };
    setIsActive(false);
    setSource(null);
    setFileName('');
  }, []);

  const startMic = useCallback(async () => {
    stopAll();
    try {
      const ctx = getCtx();
      const analyser = makeAnalyser(ctx);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      sourceNodeRef.current = src;
      setSource('mic');
      setIsActive(true);
      runAnalysis();
    } catch (err) {
      console.error('Microphone access denied:', err);
    }
  }, [stopAll, getCtx, makeAnalyser, runAnalysis]);

  const startFile = useCallback((file) => {
    stopAll();
    const ctx = getCtx();
    const analyser = makeAnalyser(ctx);

    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.src = URL.createObjectURL(file);
    audioElRef.current = audio;

    const src = ctx.createMediaElementSource(audio);
    src.connect(analyser);
    analyser.connect(ctx.destination); // output sound
    sourceNodeRef.current = src;

    setSource('file');
    setFileName(file.name);
    setIsActive(true);

    audio.play();
    runAnalysis();

    audio.onended = () => stopAll();
  }, [stopAll, getCtx, makeAnalyser, runAnalysis]);

  useEffect(() => {
    return () => {
      stopAll();
      if (ctxRef.current) ctxRef.current.close().catch(() => {});
    };
  }, [stopAll]);

  return {
    audioDataRef,
    source,
    isActive,
    sensitivity,
    setSensitivity,
    fileName,
    startMic,
    startFile,
    stopAll,
  };
}
