import { useCallback, useEffect, useRef, useState } from 'react';
import { LanguageMode } from '../types';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

function getSpeechConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as Record<string, unknown>;
  return (win.SpeechRecognition || win.webkitSpeechRecognition || null) as
    | (new () => SpeechRecognitionInstance)
    | null;
}

export function useSpeechRecognition(language: LanguageMode) {
  const [isSupported] = useState<boolean>(() => Boolean(getSpeechConstructor()));
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalCallbackRef = useRef<((text: string) => void) | null>(null);
  const transcriptRef = useRef('');

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (onFinalTranscript?: (text: string) => void) => {
      setError(null);
      setTranscript('');
      transcriptRef.current = '';
      finalCallbackRef.current = onFinalTranscript || null;

      const SpeechCtor = getSpeechConstructor();
      if (!SpeechCtor) {
        setError('Live microphone speech recognition is unavailable in this browser. Use text input or sample voice phrases below.');
        return false;
      }

      try {
        const recognition = new SpeechCtor();
        recognition.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
        recognition.continuous = false;
        recognition.interimResults = true;

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event) => {
          let combined = '';
          let hasFinal = false;
          for (let i = 0; i < event.results.length; i++) {
            combined += event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              hasFinal = true;
            }
          }
          transcriptRef.current = combined.trim();
          setTranscript(combined.trim());
          if (hasFinal && finalCallbackRef.current) {
            const cb = finalCallbackRef.current;
            finalCallbackRef.current = null;
            cb(combined.trim());
          }
        };

        recognition.onerror = (ev) => {
          setIsListening(false);
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setError('Microphone permission was denied. You can type or tap a voice phrase below anytime.');
          } else if (ev.error === 'no-speech') {
            setError('No speech detected. Try speaking closer to the mic or type below.');
          } else {
            setError(`Voice capture paused (${ev.error}). You can use the text input fallback below.`);
          }
        };

        recognition.onend = () => {
          setIsListening(false);
          if (transcriptRef.current && finalCallbackRef.current) {
            const cb = finalCallbackRef.current;
            finalCallbackRef.current = null;
            cb(transcriptRef.current);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
        return true;
      } catch {
        setError('Could not start microphone. Please use the text input or demo phrases below.');
        setIsListening(false);
        return false;
      }
    },
    [language],
  );

  return {
    isSupported,
    isListening,
    transcript,
    error,
    setError,
    startListening,
    stopListening,
  };
}
