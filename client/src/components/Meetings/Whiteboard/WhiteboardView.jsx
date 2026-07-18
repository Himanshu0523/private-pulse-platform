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

        {/* Collaboration Indicators (Mockup of other users drawing) */}
        <div className="absolute right-1/4 top-1/3 z-20 flex items-center gap-2 animate-pulse">
          <div className="h-4 w-4 rounded-full border-2 border-white bg-blue-500 shadow-md" />
          <span className="rounded-md bg-blue-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md">
            Ava is drawing...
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