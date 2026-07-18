import { Mic, MicOff, Hand, Shield, UserMinus, MoreVertical } from 'lucide-react';
import { clsx } from 'clsx';

// Simple Avatar Helper (You can move this to your generic UI components later)
function Avatar({ name, size = 40 }) {
  const initials = name?.substring(0, 2).toUpperCase() || 'U';
  return (
    <div 
      className="flex shrink-0 items-center justify-center rounded-full border border-primary/20 bg-gradient-to-br from-primary to-primaryHover font-bold text-white shadow-sm"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials}
    </div>
  );
}

export default function ParticipantItem({ 
  participant, 
  isMe, 
  isHost, 
  currentUserIsHost, 
  onMute, 
  onRemove 
}) {
  return (
    <div className="group flex items-center justify-between rounded-xl p-2.5 transition-colors hover:bg-surface2">
      
      {/* Left: Avatar & Info */}
      <div className="flex items-center gap-3 truncate">
        <div className="relative">
          <Avatar name={participant.displayName} />
          {/* Speaking Indicator Ring could go here in Phase 5 */}
        </div>
        
        <div className="flex flex-col truncate">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-text">
              {participant.displayName}
            </span>
            {isMe && <span className="shrink-0 text-[10px] font-medium text-muted">(You)</span>}
            {isHost && <Shield className="h-3.5 w-3.5 shrink-0 text-primary" />}
          </div>
          <span className="text-xs text-muted capitalize">
            {isHost ? 'Host' : 'Participant'}
          </span>
        </div>
      </div>

      {/* Right: Status Icons & Host Controls */}
      <div className="flex shrink-0 items-center gap-2">
        
        {/* Hand Raised Indicator */}
        {participant.handRaised && (
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-yellow-500/10">
            <Hand className="h-4 w-4 animate-bounce text-yellow-500" />
          </div>
        )}

        {/* Mic Status (Hidden on hover if Host is viewing someone else) */}
        <div className={clsx("flex items-center justify-center p-1.5 transition-opacity", currentUserIsHost && !isMe ? "group-hover:hidden" : "")}>
          {participant.isMuted ? (
            <MicOff className="h-4 w-4 text-red-500" />
          ) : (
            <Mic className="h-4 w-4 text-primary" />
          )}
        </div>

        {/* Hover Actions (Only visible to Host on other users) */}
        {currentUserIsHost && !isMe && (
          <div className="hidden items-center gap-1 group-hover:flex animate-fadeIn">
            {!participant.isMuted && (
              <button 
                onClick={() => onMute(participant.id)}
                title="Mute Participant"
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface hover:text-text"
              >
                <MicOff className="h-4 w-4" />
              </button>
            )}
            <button 
              onClick={() => onRemove(participant.id)}
              title="Remove from meeting"
              className="rounded-lg p-1.5 text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-500"
            >
              <UserMinus className="h-4 w-4" />
            </button>
          </div>
        )}

      </div>
    </div>
  );
}