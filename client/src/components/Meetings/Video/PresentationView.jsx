// import { useState } from 'react';
// import VideoTile from './VideoTile';

// export default function PresentationView({ sharedScreenStream, presenterId, localStream, remoteStreams }) {
//   const [position, setPosition] = useState({ x: 20, y: 20 });

//   const handleMouseDown = (e) => {
//     e.preventDefault();
//     const startX = e.clientX - position.x;
//     const startY = e.clientY - position.y;
//     const onMouseMove = (e) => setPosition({ x: e.clientX - startX, y: e.clientY - startY });
//     const onMouseUp = () => { window.removeEventListener('mousemove', onMouseMove); window.removeEventListener('mouseup', onMouseUp); };
//     window.addEventListener('mousemove', onMouseMove);
//     window.addEventListener('mouseup', onMouseUp);
//   };

//   return (
//     <div className="relative h-full bg-black">
//       {/* Shared screen */}
//       <div className="h-full w-full">
//         {sharedScreenStream && <video autoPlay playsInline className="w-full h-full object-contain" ref={ref => { if (ref) ref.srcObject = sharedScreenStream; }} />}
//       </div>
//       {/* Floating video panel */}
//       <div
//         className="absolute w-48 rounded-lg overflow-hidden shadow-xl cursor-move"
//         style={{ left: position.x, top: position.y }}
//         onMouseDown={handleMouseDown}
//       >
//         <VideoTile stream={presenterId === 'local' ? localStream : remoteStreams[presenterId]} userName={presenterId === 'local' ? 'You' : `User ${presenterId}`} />
//       </div>
//     </div>
//   );
// }


import VideoTile from './VideoTile';

export default function PresentationView({ 
  sharedScreenStream, 
  presenterId, 
  localStream, 
  remoteStreams,
  isLocalSharing
}) {
  return (
    <div className="flex h-[calc(100%-64px)] w-full flex-col gap-4 overflow-hidden p-4 sm:p-6 lg:flex-row">
      
      {/* Main Screen Share Area */}
      <div className="relative flex min-h-[50vh] flex-1 items-center justify-center overflow-hidden rounded-2xl border border-border bg-black shadow-lg">
        {sharedScreenStream ? (
          <video
            autoPlay
            playsInline
            muted // We don't want to hear our own computer audio looping
            ref={(video) => {
              if (video && sharedScreenStream) video.srcObject = sharedScreenStream;
            }}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="text-muted">Loading presentation...</div>
        )}
        
        {/* Presenter Nameplate */}
        <div className="absolute bottom-4 left-4 rounded-lg bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
          {isLocalSharing ? "You are presenting" : `User ${presenterId}'s screen`}
        </div>
      </div>

      {/* Mini Participants Sidebar */}
      <div className="flex w-full shrink-0 flex-row gap-2 overflow-x-auto lg:w-64 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden">
        
        <div className="h-32 w-48 shrink-0 lg:h-40 lg:w-full">
          <VideoTile 
            stream={localStream} 
            userName="You" 
            isLocal={true} 
            muted={true}
          />
        </div>

        {Object.entries(remoteStreams).map(([id, stream]) => (
          <div key={id} className="h-32 w-48 shrink-0 lg:h-40 lg:w-full">
            <VideoTile 
              stream={stream} 
              userName={`User ${id}`} 
            />
          </div>
        ))}
        
      </div>
    </div>
  );
}