import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Square, Send, Trash2, Play, Pause } from 'lucide-react';
import { uploadFile } from '@/features/files/api/files';
import { useSocket } from '@/hooks/useSocket';
import EVENTS from '@/constants/socketEvents';

/**
 * VoiceRecorder — Record voice messages and send them directly in chat.
 *
 * Flow:
 *   1. User clicks Mic → browser requests mic permission → recording starts
 *   2. Animated waveform + timer shows while recording
 *   3. Click Stop → audio blob is ready for preview
 *   4. User can preview (play/pause), discard, or send
 *   5. On Send → upload to /files/upload → send socket event with fileUrl + type:'voice'
 */
export default function VoiceRecorder({ conversationId }) {
  const [phase, setPhase] = useState('idle'); // idle | recording | preview | uploading
  const [duration, setDuration] = useState(0);   // seconds elapsed while recording
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioBlobRef = useRef(null);
  const audioElRef = useRef(new Audio());
  const barsRef = useRef([]);
  const animFrameRef = useRef(null);
  const analyserRef = useRef(null);

  const socket = useSocket();

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      cancelAnimationFrame(animFrameRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioElRef.current.pause();
    };
  }, [audioUrl]);

  // ─── Start Recording ───────────────────────────────────────────────
  const startRecording = useCallback(async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Set up analyser for waveform animation
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        audioBlobRef.current = blob;
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        audioElRef.current.src = url;
        setPhase('preview');
      };

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setDuration(0);
      setPhase('recording');

      // Timer
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);

      // Animate bars
      animateBars(analyser);
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError('Microphone permission denied.');
      } else {
        setError('Could not start recording.');
      }
    }
  }, []);

  // ─── Waveform Animation ─────────────────────────────────────────────
  const animateBars = (analyser) => {
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      barsRef.current.forEach((bar, i) => {
        if (!bar) return;
        const value = data[i] || 0;
        const height = Math.max(4, (value / 255) * 36);
        bar.style.height = `${height}px`;
      });
      animFrameRef.current = requestAnimationFrame(tick);
    };
    animFrameRef.current = requestAnimationFrame(tick);
  };

  // ─── Stop Recording ─────────────────────────────────────────────────
  const stopRecording = useCallback(() => {
    clearInterval(timerRef.current);
    cancelAnimationFrame(animFrameRef.current);
    mediaRecorderRef.current?.stop();
  }, []);

  // ─── Discard ────────────────────────────────────────────────────────
  const discard = useCallback(() => {
    clearInterval(timerRef.current);
    cancelAnimationFrame(animFrameRef.current);
    mediaRecorderRef.current?.stop();
    audioElRef.current.pause();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setDuration(0);
    setIsPlaying(false);
    setPhase('idle');
    setError('');
  }, [audioUrl]);

  // ─── Play / Pause Preview ───────────────────────────────────────────
  const togglePlayback = useCallback(() => {
    const el = audioElRef.current;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play();
      setIsPlaying(true);
      el.onended = () => setIsPlaying(false);
    }
  }, [isPlaying]);

  // ─── Send Voice Message ─────────────────────────────────────────────
  const sendVoice = useCallback(async () => {
    if (!audioBlobRef.current) return;
    setPhase('uploading');
    setUploadProgress(0);

    try {
      const ext = audioBlobRef.current.type.includes('ogg') ? 'ogg' : 'webm';
      const file = new File([audioBlobRef.current], `voice_${Date.now()}.${ext}`, {
        type: audioBlobRef.current.type,
      });

      const { data } = await uploadFile({
        file,
        conversationId,
        onProgress: setUploadProgress,
      });

      const fileUrl = data?.file?.url || data?.url;
      const fileSize = audioBlobRef.current.size;

      if (!fileUrl) throw new Error('Upload failed: no URL returned');

      if (socket?.connected) {
        socket.emit(EVENTS.SEND_MESSAGE, {
          conversationId,
          type: 'voice',
          fileUrl,
          fileMeta: {
            originalName: file.name,
            size: fileSize,
            mimeType: file.type,
            duration,
          },
          text: '',
        });
      }

      discard();
    } catch (err) {
      console.error('Voice upload error:', err);
      setError('Failed to send voice message. Try again.');
      setPhase('preview');
    }
  }, [conversationId, duration, socket, discard]);

  // ─── Format time ────────────────────────────────────────────────────
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  // ─── Render ─────────────────────────────────────────────────────────
  if (phase === 'idle') {
    return (
      <button
        type="button"
        onClick={startRecording}
        title="Record voice message"
        className="p-2 rounded-lg text-muted hover:text-indigo-400 hover:bg-indigo-500/10 border border-transparent hover:border-indigo-500/20 transition-all duration-200"
      >
        <Mic className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-1.5 shadow-lg animate-in fade-in slide-in-from-bottom-1 duration-200">
      {/* Error */}
      {error && (
        <span className="text-xs text-red-400">{error}</span>
      )}

      {/* Recording phase */}
      {phase === 'recording' && (
        <>
          {/* Pulsing red dot */}
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />

          {/* Live waveform bars */}
          <div className="flex items-end gap-[2px] h-9 w-16">
            {Array.from({ length: 16 }).map((_, i) => (
              <div
                key={i}
                ref={(el) => (barsRef.current[i] = el)}
                className="w-1 rounded-full bg-indigo-400 transition-none"
                style={{ height: '4px' }}
              />
            ))}
          </div>

          {/* Timer */}
          <span className="text-xs font-mono text-red-400 w-10 shrink-0">{fmt(duration)}</span>

          {/* Stop */}
          <button
            type="button"
            onClick={stopRecording}
            title="Stop recording"
            className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-all"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>

          {/* Discard */}
          <button
            type="button"
            onClick={discard}
            title="Cancel"
            className="p-1.5 rounded-lg text-muted hover:text-red-400 hover:bg-red-500/10 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </>
      )}

      {/* Preview phase */}
      {(phase === 'preview' || phase === 'uploading') && (
        <>
          {/* Play/Pause */}
          <button
            type="button"
            onClick={togglePlayback}
            disabled={phase === 'uploading'}
            title={isPlaying ? 'Pause' : 'Play preview'}
            className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 transition-all disabled:opacity-50"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>

          {/* Duration */}
          <span className="text-xs font-mono text-muted w-10 shrink-0">{fmt(duration)}</span>

          {/* Upload progress bar */}
          {phase === 'uploading' && (
            <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden w-16">
              <div
                className="h-full bg-indigo-400 transition-all duration-300 rounded-full"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          {/* Discard */}
          <button
            type="button"
            onClick={discard}
            disabled={phase === 'uploading'}
            title="Discard"
            className="p-1.5 rounded-lg text-muted hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Send */}
          <button
            type="button"
            onClick={sendVoice}
            disabled={phase === 'uploading'}
            title="Send voice message"
            className="p-1.5 rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 transition-all disabled:opacity-50 shadow-sm"
          >
            {phase === 'uploading'
              ? <span className="text-[10px] font-bold">{uploadProgress}%</span>
              : <Send className="w-3.5 h-3.5" />
            }
          </button>
        </>
      )}
    </div>
  );
}
