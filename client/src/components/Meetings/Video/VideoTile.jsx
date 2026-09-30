// import { useRef, useEffect } from 'react';

// export default function VideoTile({ stream, userName, muted }) {
//   const videoRef = useRef(null);

//   useEffect(() => {
//     if (videoRef.current && stream) videoRef.current.srcObject = stream;
//   }, [stream]);

//   return (
//     <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
//       <video ref={videoRef} autoPlay playsInline muted={muted} className="w-full h-full object-cover" />
//       <div className="absolute bottom-2 left-2 bg-black/50 text-white text-sm px-2 py-1 rounded">
//         {userName}
//       </div>
//     </div>
//   );
// }


import { useEffect, useRef } from 'react';
import { MicOff, Mic } from 'lucide-react';
import { clsx } from 'clsx';

export default function VideoTile({ 
  stream, 
  userName, 
  muted = false, 
  isLocal = false,
  isVideoOff = false,
  isSpeaking = false 
}) {
  const videoRef = useRef(null);

  // Attach the WebRTC MediaStream to the video element whenever it changes
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // Extract initials for the avatar fallback
  const initials = userName?.substring(0, 2).toUpperCase() || 'U';

  return (
    <div 
      className={clsx(
        "relative flex h-full min-h-[200px] w-full flex-col items-center justify-center overflow-hidden rounded-[14px] bg-[var(--pulse-surface)] transition-all duration-200",
        isSpeaking 
          ? "border-[1.5px] border-[var(--pulse-cyan)] shadow-sm shadow-[var(--pulse-cyan)]/20" 
          : "border border-[var(--pulse-border-subtle)] shadow-xs"
      )}
    >
      {/* If the user's camera is off, show a subdued surface avatar.
        Otherwise, show the video element.
      */}
      {isVideoOff || !stream ? (
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--pulse-primary-soft)] border border-[var(--pulse-primary)]/30 text-2xl font-bold text-[var(--pulse-primary-hover)] shadow-xs">
            {initials}
          </div>
        </div>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal} // Always mute local video so you don't hear yourself echo
          className={clsx(
            "h-full w-full object-cover",
            isLocal && "scale-x-[-1]" // Mirror local video so it acts like a real mirror
          )}
        />
      )}

      {/* Nameplate & Status Overlay */}
      <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-[8px] bg-[var(--pulse-surface-elevated)]/85 border border-[var(--pulse-border-subtle)] px-2.5 py-1.5 backdrop-blur-[12px]">
        
        {/* Mic Status Icon */}
        {muted ? (
          <MicOff className="h-3.5 w-3.5 text-[var(--pulse-danger)]" />
        ) : (
          <Mic className={clsx("h-3.5 w-3.5", isSpeaking ? "text-[var(--pulse-cyan)] pulse-signal-active" : "text-[var(--pulse-text-muted)]")} />
        )}
        
        {/* User Name */}
        <span className="truncate max-w-[140px] text-xs font-medium text-[var(--pulse-text-primary)]">
          {userName}
          {isLocal && <span className="ml-1 text-[var(--pulse-text-muted)]">(You)</span>}
        </span>
      </div>
    </div>
  );
}