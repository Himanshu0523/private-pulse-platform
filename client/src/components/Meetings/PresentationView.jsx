import { useState } from 'react';
import VideoTile from './VideoTile';

export default function PresentationView({ sharedScreenStream, presenterId, localStream, remoteStreams }) {
  const [position, setPosition] = useState({ x: 20, y: 20 });

  const handleMouseDown = (e) => {
    e.preventDefault();
    const startX = e.clientX - position.x;
    const startY = e.clientY - position.y;
    const onMouseMove = (e) => setPosition({ x: e.clientX - startX, y: e.clientY - startY });
    const onMouseUp = () => { window.removeEventListener('mousemove', onMouseMove); window.removeEventListener('mouseup', onMouseUp); };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div className="relative h-full bg-black">
      {/* Shared screen */}
      <div className="h-full w-full">
        {sharedScreenStream && <video autoPlay playsInline className="w-full h-full object-contain" ref={ref => { if (ref) ref.srcObject = sharedScreenStream; }} />}
      </div>
      {/* Floating video panel */}
      <div
        className="absolute w-48 rounded-lg overflow-hidden shadow-xl cursor-move"
        style={{ left: position.x, top: position.y }}
        onMouseDown={handleMouseDown}
      >
        <VideoTile stream={presenterId === 'local' ? localStream : remoteStreams[presenterId]} userName={presenterId === 'local' ? 'You' : `User ${presenterId}`} />
      </div>
    </div>
  );
}