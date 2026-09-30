import { useState, useEffect } from 'react';
import {
  Clock,
  MessageSquare,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Send,
  LogOut,
  Sparkles,
  ShieldCheck,
  Volume2,
} from 'lucide-react';

export default function WaitingRoom({
  roomName = 'Meeting Room',
  hostName = 'Host',
  queuePosition = 1,
  announcements = [],
  onLeave,
  onSendMessageToHost,
}) {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [message, setMessage] = useState('');
  const [localMessages, setLocalMessages] = useState([]);
  const [audioLevel, setAudioLevel] = useState(0);

  useEffect(() => {
    if (isMuted) return;

    const interval = setInterval(() => {
      setAudioLevel(Math.floor(Math.random() * 40) + 40);
    }, 200);
    return () => clearInterval(interval);
  }, [isMuted]);

  const currentAudioLevel = isMuted ? 0 : audioLevel;
  const displayAnnouncements = [...announcements, ...localMessages];

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    if (onSendMessageToHost) {
      onSendMessageToHost(message);
    }
    setLocalMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: `You to Host: "${message}"`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setMessage('');
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-slate-950 px-4 py-8 text-slate-100 selection:bg-indigo-500 selection:text-white">
      {/* Background Subtle Gradient Blobs */}
      <div className="pointer-events-none absolute left-1/4 top-1/4 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/10 blur-3xl" />
      <div className="pointer-events-none absolute right-1/4 bottom-1/4 h-96 w-96 translate-x-1/2 translate-y-1/2 rounded-full bg-purple-600/10 blur-3xl" />

      {/* Main Glass Card */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col gap-6 rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl backdrop-blur-2xl sm:p-8 lg:flex-row">
        {/* Left Column: Waiting Status & Camera Preview */}
        <div className="flex flex-1 flex-col justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-400">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              Pulse Waiting Lobby
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {roomName}
            </h1>
            <p className="mt-1 text-sm text-slate-400 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Hosted by{' '}
              <span className="font-semibold text-slate-200">{hostName}</span>
            </p>
          </div>

          {/* Camera / Audio Mirror Test */}
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-inner flex items-center justify-center">
            {!isVideoOff ? (
              <div className="relative h-full w-full bg-slate-900 flex flex-col items-center justify-center">
                <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 font-bold text-white text-3xl shadow-xl">
                  YOU
                  <span className="absolute inset-0 rounded-full border border-indigo-400/50 animate-ping" />
                </div>
                <p className="mt-3 text-xs text-slate-400 font-medium">Camera Active Preview</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-500">
                <VideoOff className="h-12 w-12 mb-2 text-slate-600" />
                <span className="text-sm font-medium">Camera Preview Off</span>
              </div>
            )}

            {/* Audio Indicator Bar */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/80 p-2 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-medium text-slate-300">Mic Status</span>
              </div>
              <div className="flex items-center gap-1 h-3 w-32 bg-slate-800 rounded-full overflow-hidden px-1">
                <div
                  className="h-1.5 rounded-full bg-emerald-400 transition-all duration-150"
                  style={{ width: `${currentAudioLevel}%` }}
                />
              </div>
            </div>
          </div>

          {/* Media Quick Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className={`flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all border ${
                  isMuted
                    ? 'border-rose-500/40 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30'
                    : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isMuted ? 'Muted' : 'Microphone On'}
              </button>

              <button
                onClick={() => setIsVideoOff(!isVideoOff)}
                className={`flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all border ${
                  isVideoOff
                    ? 'border-rose-500/40 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30'
                    : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {isVideoOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                {isVideoOff ? 'Camera Off' : 'Camera On'}
              </button>
            </div>

            <button
              onClick={onLeave}
              className="flex h-11 items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-600/20 px-4 text-xs font-semibold text-rose-400 hover:bg-rose-600 hover:text-white transition-all"
            >
              <LogOut className="h-4 w-4" />
              Leave Lobby
            </button>
          </div>
        </div>

        {/* Right Column: Host Feed & Queue Info */}
        <div className="flex w-full flex-col justify-between gap-6 border-t border-slate-800 pt-6 lg:w-80 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          {/* Queue Status Box */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5 font-medium">
                <Clock className="h-3.5 w-3.5 text-indigo-400" /> Waiting Queue
              </span>
              <span className="font-semibold text-indigo-400">Position #{queuePosition}</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600/20 border border-indigo-500/30 font-bold text-indigo-400">
                {queuePosition}
              </div>
              <p className="text-xs text-slate-300">
                The host has been notified of your arrival. Please wait to be admitted.
              </p>
            </div>
          </div>

          {/* Announcements & Chat Feed */}
          <div className="flex flex-1 flex-col gap-3 min-h-[160px] overflow-hidden">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-indigo-400" /> Host Updates
            </h3>
            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {displayAnnouncements.length === 0 ? (
                <div className="text-xs text-slate-500 italic p-2">No messages from host yet.</div>
              ) : (
                displayAnnouncements.map((ann) => (
                  <div key={ann.id} className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                      <span className="font-semibold text-slate-400">{hostName}</span>
                      <span>{ann.time}</span>
                    </div>
                    <p className="text-slate-200">{ann.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Direct Message to Host Form */}
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              placeholder="Message the host..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-md"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}