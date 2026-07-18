import { Loader2, Zap, Wifi, ShieldCheck, Video } from 'lucide-react';

export default function MeetingLoading({ status = "Connecting to secure server..." }) {
  return (
    <div className="relative flex h-screen w-full items-center justify-center overflow-hidden bg-background">
      
      {/* Background Ambient Glow */}
      <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[120px]" />

      {/* Glass Loading Card */}
      <div className="relative z-10 flex flex-col items-center justify-center rounded-3xl border border-border bg-surface/50 p-10 text-center shadow-2xl backdrop-blur-xl animate-fadeInUp">
        
        {/* Glowing Logo */}
        <div className="relative mb-8 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primaryHover shadow-lg shadow-primary/30 animate-pulseGlow">
          <Zap className="h-10 w-10 text-white" />
          {/* Orbiting loading spinner */}
          <div className="absolute -inset-4 animate-spin rounded-full border-2 border-transparent border-t-primary/50" />
        </div>

        <h2 className="mb-2 text-2xl font-bold tracking-tight text-text">
          Joining Pulse Room
        </h2>
        
        <div className="mb-8 flex items-center gap-2 text-sm font-medium text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>{status}</span>
        </div>

        {/* Micro-interaction Connection Steps */}
        <div className="flex w-full max-w-xs flex-col gap-3 text-left">
          <Step icon={Wifi} label="Establishing Socket connection" done={true} />
          <Step icon={ShieldCheck} label="Securing end-to-end tunnel" done={true} />
          <Step icon={Video} label="Accessing media devices" done={false} active={true} />
        </div>
      </div>
    </div>
  );
}

// Helper for the loading steps
function Step({ icon: Icon, label, done, active }) {
  return (
    <div className={`flex items-center gap-3 text-sm transition-all duration-300 ${done ? 'text-primary' : active ? 'text-text' : 'text-muted/50'}`}>
      <div className={`flex h-6 w-6 items-center justify-center rounded-full border ${done ? 'border-primary bg-primary/10' : active ? 'border-border bg-surface' : 'border-transparent'}`}>
        <Icon className="h-3 w-3" />
      </div>
      <span className="font-medium">{label}</span>
    </div>
  );
}