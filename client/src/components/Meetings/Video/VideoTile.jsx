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
        "relative flex h-full min-h-[200px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-surface transition-all duration-300",
        isSpeaking ? "border-2 border-primary shadow-lg shadow-primary/20" : "border border-border shadow-sm hover:shadow-md"
      )}
    >
      {/* If the user's camera is off, show a premium gradient avatar.
        Otherwise, show the video element.
      */}
      {isVideoOff || !stream ? (
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primaryHover text-3xl font-bold text-white shadow-lg">
          {initials}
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
      <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-background/80 px-2.5 py-1.5 backdrop-blur-md">
        
        {/* Mic Status Icon */}
        {muted ? (
          <MicOff className="h-3.5 w-3.5 text-red-500" />
        ) : (
          <Mic className={clsx("h-3.5 w-3.5", isSpeaking ? "text-primary animate-pulse" : "text-muted")} />
        )}
        
        {/* User Name */}
        <span className="truncate max-w-[120px] text-xs font-semibold text-text">
          {userName}
          {isLocal && <span className="ml-1 text-muted">(You)</span>}
        </span>
      </div>
    </div>
  );
}