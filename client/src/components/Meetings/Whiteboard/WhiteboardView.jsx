import VideoTile from '../Video/VideoTile';
import WhiteboardToolbar from './WhitboardToolbar';

export default function WhiteboardView({
  localStream,
  remoteStreams,
  onCloseWhiteboard
}) {
  return (
    <div className="flex h-[calc(100%-64px)] w-full flex-col gap-4 overflow-hidden p-4 sm:p-6 lg:flex-row">
      
      {/* Main Canvas Area */}
      <div className="relative flex min-h-[50vh] flex-1 overflow-hidden rounded-2xl border border-border bg-surface shadow-inner">
        
        {/* CSS Dot Grid Pattern for that premium digital whiteboard feel */}
        <div 
          className="absolute inset-0 opacity-[0.15] dark:opacity-[0.05]"
          style={{
            backgroundImage: 'radial-gradient(var(--text-muted) 1px, transparent 1px)',
            backgroundSize: '24px 24px'
          }}
        />

        {/* Toolbar Component */}
        <WhiteboardToolbar onClose={onCloseWhiteboard} />

        {/* This is where you will inject your actual Canvas reference.
          Example: <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
        */}
        <div className="absolute inset-0 z-10 flex cursor-crosshair items-center justify-center">
          <span className="rounded-full bg-background/50 px-4 py-2 font-mono text-sm text-muted backdrop-blur-sm">
            Canvas Interactive Area (Waiting for WebRTC/Socket logic)
          </span>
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