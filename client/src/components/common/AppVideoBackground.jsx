import { useRef, useEffect } from 'react';
import bgVideo from '@/asserts/bgImage.mp4';

/**
 * Global background video layer.
 * Plays `bgImage.mp4` continuously on an infinite loop at slow speed (default 0.5x),
 * with a light/ambient overlay to ensure excellent readability across all pages.
 */
export default function AppVideoBackground({ speed = 0.5, opacity = "opacity-75 dark:opacity-55" }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  const handleLoadedMetadata = (e) => {
    e.target.playbackRate = speed;
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Infinite slow-motion video */}
      <video
        ref={videoRef}
        key={bgVideo}
        src={bgVideo}
        autoPlay
        loop
        muted
        playsInline
        onLoadedData={(e) => {
          e.target.playbackRate = speed;
          e.target.play().catch(() => {});
        }}
        onLoadedMetadata={handleLoadedMetadata}
        className={`w-full h-full object-cover ${opacity} transition-opacity duration-500`}
      />

      {/* Subtle translucent overlay for text contrast while keeping background video vivid */}
      <div className="absolute inset-0 bg-white/40 dark:bg-slate-950/60" />
    </div>
  );
}
