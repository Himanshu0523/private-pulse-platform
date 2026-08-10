import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCallStore } from '@/features/calls/store/callStore';
import { useCall } from '@/features/calls/hooks/useCall';
import { Phone, PhoneOff, Video, ArrowLeft, Shield, Volume2 } from 'lucide-react';
import { startRingtone, stopRingtone } from '@/utils/soundEffects';

export default function IncomingCallPage() {
  const navigate = useNavigate();
  const incomingCall = useCallStore((s) => s.incomingCall);
  const { acceptCall, rejectCall } = useCall();

  useEffect(() => {
    if (incomingCall) {
      startRingtone();
    } else {
      stopRingtone();
    }
    return () => {
      stopRingtone();
    };
  }, [incomingCall]);

  if (!incomingCall) {
    return (
      <div className="flex h-full min-h-[80vh] flex-col items-center justify-center p-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-surface border border-border shadow-inner text-muted mb-4">
          <Phone className="h-9 w-9 opacity-40" />
        </div>
        <h2 className="text-2xl font-bold text-text mb-2">No Active Incoming Call</h2>
        <p className="max-w-md text-sm text-muted mb-6">
          When someone calls you, their call notification will appear here and across your screen.
        </p>
        <button
          onClick={() => navigate('/calls')}
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 hover:bg-primaryHover transition-all active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Calls Hub
        </button>
      </div>
    );
  }

  const fromData = incomingCall.from;
  const callerName = typeof fromData === 'object'
    ? (fromData?.displayName || fromData?.username || 'Incoming Call')
    : 'Incoming Call';
  const callerAvatar = typeof fromData === 'object' ? fromData?.avatar : null;
  const isVideo = incomingCall.type === 'video';

  const handleAccept = () => {
    stopRingtone();
    acceptCall(incomingCall.callId);
  };

  const handleReject = () => {
    stopRingtone();
    rejectCall(incomingCall.callId);
    navigate('/calls');
  };

  return (
    <div className="relative flex min-h-[85vh] w-full flex-col items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-b from-slate-950 via-slate-900 to-black p-6 text-white shadow-2xl">
      {/* Top Floating Back Button */}
      <div className="absolute top-6 left-6 z-20 flex items-center gap-3">
        <button
          onClick={() => navigate('/calls')}
          className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/20 transition-all active:scale-95 shadow-lg"
          title="Back to Calls Hub"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Hub</span>
        </button>
      </div>

      {/* Background glow ambient circles */}
      <div className="pointer-events-none absolute -left-20 -top-20 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />

      {/* Security badge */}
      <div className="mb-8 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 backdrop-blur-md">
        <Shield className="h-4 w-4 text-emerald-400" />
        <span className="text-xs font-medium text-slate-300">End-to-End Encrypted Signal</span>
      </div>

      {/* Main Caller Card */}
      <div className="relative flex w-full max-w-md flex-col items-center gap-8 rounded-3xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur-xl shadow-2xl">
        {/* Animated Avatar Rings */}
        <div className="relative flex items-center justify-center py-4">
          <span className="absolute h-36 w-36 rounded-full bg-primary/20 animate-ping" />
          <span
            className="absolute h-48 w-48 rounded-full bg-primary/10 animate-ping"
            style={{ animationDelay: '300ms' }}
          />

          {callerAvatar ? (
            <img
              src={callerAvatar}
              alt={callerName}
              className="relative h-28 w-28 rounded-full object-cover ring-4 ring-primary/50 shadow-2xl shadow-primary/30"
            />
          ) : (
            <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-primary via-primary to-primaryHover ring-4 ring-primary/50 text-white text-4xl font-bold shadow-2xl shadow-primary/30">
              {callerName.substring(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Call Info */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/20 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary border border-primary/30">
            {isVideo ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
            Incoming {incomingCall.type} Call
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">{callerName}</h1>
          <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <Volume2 className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
            Ringing… Click accept to start conversation
          </p>
        </div>

        {/* Action Control Buttons */}
        <div className="mt-4 flex items-center justify-center gap-10">
          {/* Decline Button */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={handleReject}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-tr from-red-600 to-rose-500 text-white shadow-xl shadow-red-600/30 hover:scale-105 active:scale-95 transition-all"
              title="Decline Call"
            >
              <PhoneOff className="h-7 w-7" />
            </button>
            <span className="text-xs font-medium text-slate-400">Decline</span>
          </div>

          {/* Accept Button */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={handleAccept}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-600 to-green-500 text-white shadow-xl shadow-emerald-500/40 hover:scale-105 active:scale-95 transition-all animate-bounce"
              title="Accept Call"
            >
              <Phone className="h-7 w-7" />
            </button>
            <span className="text-xs font-medium text-emerald-400 font-semibold">Accept</span>
          </div>
        </div>
      </div>
    </div>
  );
}