import { useCallback, useEffect, useRef, useState } from 'react';
import { LanguageMode } from '../types';

function downsampleBuffer(buffer: Float32Array, inputRate: number, targetRate: number): Float32Array {
  if (targetRate === inputRate) return buffer;
  const ratio = inputRate / targetRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

function encodeWav16kBase64(samples: Float32Array, sampleRate = 16000): string {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export interface WisprTranscribeOptions {
  language: LanguageMode;
  dictionaryContext: string[];
  ownerName: string;
}

export function useWisprFlow() {
  const [serverConfigured, setServerConfigured] = useState<boolean>(false);
  const [statusChecked, setStatusChecked] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const chunksRef = useRef<Float32Array[]>([]);

  const checkStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/wispr/status');
      if (res.ok) {
        const data = (await res.json()) as { configured?: boolean };
        setServerConfigured(Boolean(data.configured));
      } else {
        setServerConfigured(false);
      }
    } catch {
      setServerConfigured(false);
    } finally {
      setStatusChecked(true);
    }
  }, []);

  useEffect(() => {
    checkStatus();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [checkStatus]);

  const cleanupAudioNodes = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startRecording = useCallback(async (): Promise<boolean> => {
    if (!navigator.mediaDevices?.getUserMedia) return false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);

      chunksRef.current = [];
      processor.onaudioprocess = (ev) => {
        const input = ev.inputBuffer.getChannelData(0);
        chunksRef.current.push(new Float32Array(input));
      };

      source.connect(processor);
      processor.connect(ctx.destination);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      sourceRef.current = source;
      processorRef.current = processor;
      setIsRecording(true);
      return true;
    } catch {
      cleanupAudioNodes();
      setIsRecording(false);
      return false;
    }
  }, []);

  const stopAndTranscribe = useCallback(
    async (opts: WisprTranscribeOptions): Promise<{ text: string; error?: string }> => {
      setIsRecording(false);
      const inputRate = audioCtxRef.current?.sampleRate || 44100;
      cleanupAudioNodes();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        await audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }

      const totalLen = chunksRef.current.reduce((sum, c) => sum + c.length, 0);
      if (totalLen === 0) {
        return { text: '', error: 'No audio captured. Please try speaking again.' };
      }

      const merged = new Float32Array(totalLen);
      let offset = 0;
      for (const chunk of chunksRef.current) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }
      chunksRef.current = [];

      const resampled = downsampleBuffer(merged, inputRate, 16000);
      const audioBase64 = encodeWav16kBase64(resampled, 16000);

      const languageHints =
        opts.language === 'ta' ? ['ta'] : opts.language === 'en' ? ['en'] : ['ta', 'en'];

      try {
        const res = await fetch('/api/wispr/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audio: audioBase64,
            language: languageHints,
            dictionaryContext: opts.dictionaryContext,
            ownerName: opts.ownerName,
          }),
        });
        const data = (await res.json()) as { text?: string; message?: string; error?: string };
        if (!res.ok) {
          return {
            text: '',
            error: data.message || data.error || 'Wispr Flow transcription failed',
          };
        }
        return { text: (data.text || '').trim() };
      } catch {
        return {
          text: '',
          error: 'Could not reach Wispr Flow backend proxy.',
        };
      }
    },
    [],
  );

  const cancelRecording = useCallback(() => {
    setIsRecording(false);
    chunksRef.current = [];
    cleanupAudioNodes();
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  return {
    serverConfigured,
    statusChecked,
    isRecording,
    checkStatus,
    startRecording,
    stopAndTranscribe,
    cancelRecording,
  };
}
