/**
 * useVoice Hook - Voice Recognition & Speech Synthesis for E.V.E
 */
import { useState, useRef, useCallback } from 'react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export const useVoice = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState(null);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioElementRef = useRef(null);
  const streamRef = useRef(null);

  // Start recording from microphone
  const startRecording = useCallback(async () => {
    try {
      setError(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true
        } 
      });
      
      streamRef.current = stream;
      audioChunksRef.current = [];
      
      // Use webm format for better compatibility
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') 
        ? 'audio/webm' 
        : 'audio/mp4';
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.start(100); // Collect data every 100ms
      setIsRecording(true);
      
    } catch (err) {
      console.error('Microphone error:', err);
      setError('Impossible d\'accéder au microphone. Vérifiez les permissions.');
    }
  }, []);

  // Stop recording and get transcript
  const stopRecording = useCallback(async () => {
    return new Promise((resolve, reject) => {
      if (!mediaRecorderRef.current || !isRecording) {
        resolve(null);
        return;
      }
      
      const mediaRecorder = mediaRecorderRef.current;
      
      mediaRecorder.onstop = async () => {
        setIsRecording(false);
        setIsTranscribing(true);
        
        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
        
        try {
          // Create blob from chunks
          const audioBlob = new Blob(audioChunksRef.current, { 
            type: mediaRecorder.mimeType 
          });
          
          // Check if we have audio data
          if (audioBlob.size < 1000) {
            setIsTranscribing(false);
            setError('Enregistrement trop court. Parlez plus longtemps.');
            resolve(null);
            return;
          }
          
          // Send to backend for transcription
          const formData = new FormData();
          formData.append('file', audioBlob, 'recording.webm');
          
          const response = await fetch(`${API_URL}/api/voice/transcribe?language=fr`, {
            method: 'POST',
            body: formData
          });
          
          if (!response.ok) {
            throw new Error('Transcription failed');
          }
          
          const data = await response.json();
          setIsTranscribing(false);
          resolve(data.text);
          
        } catch (err) {
          console.error('Transcription error:', err);
          setIsTranscribing(false);
          setError('Erreur de transcription. Réessayez.');
          reject(err);
        }
      };
      
      mediaRecorder.stop();
    });
  }, [isRecording]);

  // Text-to-Speech: Speak text with E.V.E's voice
  const speak = useCallback(async (text, voice = 'nova') => {
    if (!text || isSpeaking) return;
    
    try {
      setError(null);
      setIsSpeaking(true);
      
      // Truncate if too long
      const truncatedText = text.length > 4000 ? text.substring(0, 4000) + '...' : text;
      
      const response = await fetch(`${API_URL}/api/voice/synthesize?text=${encodeURIComponent(truncatedText)}&voice=${voice}&speed=1.0&format=mp3`, {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error('Speech synthesis failed');
      }
      
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      // Play audio
      if (audioElementRef.current) {
        audioElementRef.current.pause();
      }
      
      const audio = new Audio(audioUrl);
      audioElementRef.current = audio;
      
      audio.onended = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
      };
      
      audio.onerror = () => {
        setIsSpeaking(false);
        setError('Erreur de lecture audio.');
        URL.revokeObjectURL(audioUrl);
      };
      
      await audio.play();
      
    } catch (err) {
      console.error('TTS error:', err);
      setIsSpeaking(false);
      setError('Erreur de synthèse vocale.');
    }
  }, [isSpeaking]);

  // Stop speaking
  const stopSpeaking = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }
    setIsSpeaking(false);
  }, []);

  // Cancel recording without transcribing
  const cancelRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    setIsRecording(false);
    audioChunksRef.current = [];
  }, [isRecording]);

  return {
    // State
    isRecording,
    isTranscribing,
    isSpeaking,
    error,
    
    // Actions
    startRecording,
    stopRecording,
    cancelRecording,
    speak,
    stopSpeaking,
    
    // Clear error
    clearError: () => setError(null)
  };
};

export default useVoice;
