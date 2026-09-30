import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Video, VideoOff, Sparkles, Volume2, ShieldCheck } from 'lucide-react';

export default function PreJoinScreen({
  meetingTitle = "Pulse Meeting",
  userName = "",
  onJoin = () => {},
  onCancel = () => {}
}) {
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [displayName, setDisplayName] = useState(userName || '');
  const [audioLevel, setAudioLevel] = useState(0);
  const [deviceError, setDeviceError] = useState(null);

  // Audio Context & Analyser for real-time audio meter visualizer
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);

  useEffect(() => {
    let localStream = null;

    async function initMedia() {
      try {
        setDeviceError(null);
        localStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: true
        });
        setStream(localStream);

        if (videoRef.current) {
          videoRef.current.srcObject = localStream;
        }

        // Setup Audio Visualizer Meter
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && localStream.getAudioTracks().length > 0) {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          analyserRef.current = analyser;

          const source = audioCtx.createMediaStreamSource(localStream);
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateMeter = () => {
            if (analyserRef.current) {
              analyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const average = sum / dataArray.length;
              setAudioLevel(Math.min(100, Math.round((average / 128) * 100)));
            }
            animFrameRef.current = requestAnimationFrame(updateMeter);
          };

          updateMeter();
        }
      } catch (err) {
        console.warn('[PreJoinScreen] Could not access camera/mic:', err);
        setDeviceError('Camera or Microphone access denied. You can join with media off.');
      }
    }

    initMedia();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const toggleMic = () => {
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !isMicOn;
      }
    }
    setIsMicOn(!isMicOn);
  };

  const toggleCamera = () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !isVideoOn;
      }
    }
    setIsVideoOn(!isVideoOn);
  };

  const handleJoinClick = () => {
    onJoin({
      displayName,
      isMicOn,
      isVideoOn,
      stream
    });
  };

  const initials = (displayName || 'U').substring(0, 2).toUpperCase();

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[var(--pulse-bg)] px-4 py-8 text-[var(--pulse-text-primary)] select-none">
      <div className="w-full max-w-4xl space-y-6">
        
        {/* Header Branding */}
        <div className="flex items-center justify-between border-b border-[var(--pulse-border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--pulse-primary)]/15 border border-[var(--pulse-primary)]/30 text-[var(--pulse-primary)] font-bold text-base shadow-xs">
              P
            </div>
            <span className="text-lg font-semibold tracking-wide text-[var(--pulse-text-primary)]">PULSE</span>
            <span className="w-2 h-2 rounded-full bg-[var(--pulse-cyan)] pulse-signal-active" />
          </div>

          <div className="flex items-center gap-2 rounded-full bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] px-3 py-1 text-xs text-[var(--pulse-text-secondary)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--pulse-primary-hover)]" /> End-to-End Encrypted
          </div>
        </div>

        {/* Title */}
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] border border-[var(--pulse-primary)]/20 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" /> Ready to Join
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--pulse-text-primary)]">{meetingTitle}</h1>
          <p className="text-xs sm:text-sm text-[var(--pulse-text-secondary)]">Configure your camera and microphone before entering the room</p>
        </div>

        {/* Main 2-Column Split: Preview + Settings */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          
          {/* Left: Camera Preview Tile */}
          <div className="md:col-span-7 flex flex-col items-center">
            <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-[14px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] shadow-lg">
              
              {!isVideoOn || !stream || deviceError ? (
                <div className="flex flex-col items-center justify-center gap-3">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--pulse-primary)]/20 border border-[var(--pulse-primary)]/40 text-2xl font-bold text-[var(--pulse-primary-hover)] shadow-xs">
                    {initials}
                  </div>
                  <span className="text-xs font-medium text-[var(--pulse-text-secondary)]">Camera is turned off</span>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover scale-x-[-1]"
                />
              )}

              {/* In-Preview Quick Toggle Floating Dock */}
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-[12px] border border-[var(--pulse-border)] bg-[var(--pulse-surface-elevated)]/85 px-4 py-2 backdrop-blur-[18px] shadow-md">
                <button
                  onClick={toggleMic}
                  className={`flex h-10 w-10 items-center justify-center rounded-[10px] transition cursor-pointer ${
                    isMicOn
                      ? 'bg-[var(--pulse-surface)] text-[var(--pulse-text-primary)] border border-[var(--pulse-border-subtle)] hover:bg-[var(--pulse-surface-hover)]'
                      : 'bg-[var(--pulse-danger)]/15 border border-[var(--pulse-danger)]/40 text-[var(--pulse-danger)] hover:bg-[var(--pulse-danger)]/25'
                  }`}
                  title={isMicOn ? 'Mute Mic' : 'Unmute Mic'}
                >
                  {isMicOn ? <Mic className="h-4.5 w-4.5" /> : <MicOff className="h-4.5 w-4.5" />}
                </button>

                <button
                  onClick={toggleCamera}
                  className={`flex h-10 w-10 items-center justify-center rounded-[10px] transition cursor-pointer ${
                    isVideoOn
                      ? 'bg-[var(--pulse-surface)] text-[var(--pulse-text-primary)] border border-[var(--pulse-border-subtle)] hover:bg-[var(--pulse-surface-hover)]'
                      : 'bg-[var(--pulse-danger)]/15 border border-[var(--pulse-danger)]/40 text-[var(--pulse-danger)] hover:bg-[var(--pulse-danger)]/25'
                  }`}
                  title={isVideoOn ? 'Turn Camera Off' : 'Turn Camera On'}
                >
                  {isVideoOn ? <Video className="h-4.5 w-4.5" /> : <VideoOff className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            {/* Realtime Audio Meter */}
            <div className="mt-3 flex w-full items-center gap-3 rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)]/60 px-4 py-2">
              <Volume2 className="h-4 w-4 text-[var(--pulse-cyan)] shrink-0" />
              <div className="flex-1 text-xs font-medium text-[var(--pulse-text-secondary)]">Mic Test:</div>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--pulse-bg-secondary)]">
                <div
                  className="h-full bg-gradient-to-r from-[var(--pulse-cyan)] to-[var(--pulse-primary)] transition-all duration-75"
                  style={{ width: `${isMicOn ? audioLevel : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: User Identity & Join Action Form */}
          <div className="md:col-span-5 flex flex-col space-y-5 rounded-[14px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] p-6 shadow-sm">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--pulse-text-secondary)] uppercase tracking-wider">Your Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-[10px] border border-[var(--pulse-border)] bg-[var(--pulse-bg-secondary)] px-4 py-3 text-sm text-[var(--pulse-text-primary)] placeholder-[var(--pulse-text-muted)] focus:border-[var(--pulse-primary)] focus:outline-none transition-colors"
              />
            </div>

            {deviceError && (
              <div className="rounded-[10px] border border-[var(--pulse-warning)]/30 bg-[var(--pulse-warning-soft)] p-3 text-xs text-[var(--pulse-warning)]">
                {deviceError}
              </div>
            )}

            <div className="space-y-3 pt-2">
              <button
                onClick={handleJoinClick}
                disabled={!displayName.trim()}
                className="w-full rounded-[10px] bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] active:scale-[0.98] text-white font-medium py-3 px-6 shadow-xs transition duration-150 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                Join Meeting
              </button>

              <button
                onClick={onCancel}
                className="w-full rounded-[10px] border border-[var(--pulse-border)] bg-[var(--pulse-surface-hover)] hover:bg-[var(--pulse-surface-active)] text-[var(--pulse-text-secondary)] font-medium py-2.5 px-6 transition duration-150 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
