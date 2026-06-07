// client/src/hooks/useVoiceInterface.js
// Web Speech API with server fallbacks for TTS and STT.
import { useRef, useState, useCallback } from 'react';
import api from '../api/axios';

export function useVoiceInterface() {
  const [isListening, setIsListening]   = useState(false);
  const [isSpeaking, setIsSpeaking]     = useState(false);
  const [transcript, setTranscript]     = useState('');
  const [response, setResponse]         = useState('');
  const [language, setLanguage]         = useState('en-IN');
  const recognitionRef = useRef(null);
  const synthRef       = useRef(window.speechSynthesis);

  // â”€â”€ Speak text (Web Speech API + piper fallback) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const speak = useCallback(async (text, lang = 'en') => {
    setIsSpeaking(true);
    try {
      // Try Web Speech API first
      if ('speechSynthesis' in window) {
        await new Promise((resolve, reject) => {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang  = lang === 'hi' ? 'hi-IN' : lang === 'te' ? 'te-IN' : 'en-IN';
          utterance.rate  = 0.9;
          utterance.pitch = 1.05;
          utterance.onend = resolve;
          utterance.onerror = reject;
          synthRef.current.speak(utterance);
        });
        return;
      }
    } catch { /* fall through */ }

    // Piper TTS server fallback
    try {
      const res = await api.post('/api/v1/voice/speak', { text, language: lang });
      if (res.data.audioUrl) {
        const audio = new Audio(res.data.audioUrl);
        await audio.play();
      } else if (res.data.base64) {
        const blob = new Blob(
          [Uint8Array.from(atob(res.data.base64), c => c.charCodeAt(0))],
          { type: 'audio/wav' }
        );
        const url   = URL.createObjectURL(blob);
        const audio = new Audio(url);
        await audio.play();
        URL.revokeObjectURL(url);
      }
    } catch { /* silently fail */ }
    setIsSpeaking(false);
  }, []);

  // â”€â”€ Start listening (Web Speech API) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const startListening = useCallback(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      console.warn('[Voice] Web Speech API not available');
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = language;

    recognition.onstart  = () => setIsListening(true);
    recognition.onend    = () => setIsListening(false);
    recognition.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setTranscript(text);
      // Auto-detect language from result
      if (text.match(/[ऀ-ॿ]/)) setLanguage('hi-IN');
      else if (text.match(/[ఀ-౿]/)) setLanguage('te-IN');
      else setLanguage('en-IN');
    };

    recognition.start();
    recognitionRef.current = recognition;
  }, [language]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  // â”€â”€ Process voice command via API â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const processCommand = useCallback(async (text, currentPage) => {
    try {
      const lang = language.startsWith('hi') ? 'hi' : language.startsWith('te') ? 'te' : 'en';
      const res  = await api.post('/api/v1/voice/command', {
        transcript: text, currentPage, language: lang,
      });
      setResponse(res.data.response || '');
      if (res.data.spokenText) {
        await speak(res.data.spokenText, lang);
      }
      return res.data;
    } catch (err) {
      console.error('[Voice] processCommand error:', err);
      return null;
    }
  }, [language, speak]);

  return {
    isListening, isSpeaking, transcript, response, language,
    speak, startListening, stopListening, processCommand,
  };
}
