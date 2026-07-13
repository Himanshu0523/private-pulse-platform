import { useRef, useEffect } from 'react';

export default function VideoTile({ stream, userName, muted }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
      <video ref={videoRef} autoPlay playsInline muted={muted} className="w-full h-full object-cover" />
      <div className="absolute bottom-2 left-2 bg-black/50 text-white text-sm px-2 py-1 rounded">
        {userName}
      </div>
    </div>
  );
}