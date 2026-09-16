import { useRef, useEffect, useState } from 'react';
import bgVideo from '@/asserts/bgImage.mp4';

const PUBLIC_VIDEO = '/bgImage.mp4';

/**
 * Global background video layer.
 * Plays background video continuously on an infinite loop at slow speed (default 0.5x),
 * with a light/ambient overlay to ensure excellent readability across all pages.
 */
export default function AppVideoBackground({ speed = 0.5, opacity = "opacity-90 dark:opacity-75" }) {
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

  if (loadError) {
    return (
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 dark:from-indigo-950/20 dark:to-slate-950" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Infinite slow-motion video */}
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        onError={() => setLoadError(true)}
        onLoadedData={(e) => {
          e.target.playbackRate = speed;
          e.target.play().catch(() => {});
        }}
        onLoadedMetadata={handleLoadedMetadata}
        className={`w-full h-full object-cover ${opacity} transition-opacity duration-500`}
      >
        <source src={PUBLIC_VIDEO} type="video/mp4" />
        <source src={bgVideo} type="video/mp4" />
      </video>

      {/* Transparent overlay allowing video/artwork to shine through with high clarity */}
      <div className="absolute inset-0 bg-white/15 dark:bg-slate-950/30 backdrop-blur-[1px]" />
    </div>
  );
}
