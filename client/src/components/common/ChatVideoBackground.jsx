import { useRef, useEffect, useState } from 'react';
import bgVideo from '@/asserts/bgImage.mp4';

const PUBLIC_VIDEO = '/bgImage.mp4';

export default function ChatVideoBackground({ children, className = '', speed = 0.5 }) {
  const videoRef = useRef(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  const handleLoadedMetadata = (e) => {
    e.target.playbackRate = speed;
  };

  return (
    <div className={`relative overflow-hidden flex-1 flex flex-col ${className}`}>
      {/* Infinite slow-motion background video */}
      {!loadError && (
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onError={() => setLoadError(true)}
          onLoadedMetadata={handleLoadedMetadata}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-50 dark:opacity-30 transition-opacity duration-500"
        >
          <source src={PUBLIC_VIDEO} type="video/mp4" />
          <source src={bgVideo} type="video/mp4" />
        </video>
      )}

      {/* Light background overlay for text contrast & aesthetic ambient glow */}
      <div className="absolute inset-0 bg-white/65 dark:bg-slate-950/80 backdrop-blur-[1px] pointer-events-none" />

      {/* Message content container */}
      <div className="relative z-10 flex-1 flex flex-col overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
