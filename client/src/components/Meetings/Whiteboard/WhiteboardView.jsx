import VideoTile from '../Video/VideoTile';
import WhiteboardCanvas from '@/features/whiteboard/components/WhiteboardCanvas';
import WhiteboardToolbar from '@/features/whiteboard/components/WhiteboardToolbar';
import { useWhiteboardSocket } from '@/features/whiteboard/hooks/useWhiteboardSocket';
import { X, Layers } from 'lucide-react';

export default function WhiteboardView({
  roomCode,
  localStream,
  remoteStreams,
  onCloseWhiteboard,
}) {
  const activeRoomId = roomCode ? `room-${roomCode}` : 'meeting-board';
  useWhiteboardSocket(activeRoomId);

  return (
    <div className="flex h-[calc(100%-64px)] w-full flex-col gap-4 overflow-hidden p-4 sm:p-6 lg:flex-row bg-slate-950">
      {/* Main Canvas Area */}
      <div className="relative flex min-h-[50vh] flex-1 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header strip with title and close */}
        <div className="absolute top-3 left-4 right-4 z-40 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl backdrop-blur-md">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-semibold text-white">Meeting Whiteboard</span>
            <span className="text-[10px] text-slate-400 font-mono">({activeRoomId})</span>
          </div>

          <button
            onClick={onCloseWhiteboard}
            className="pointer-events-auto p-2 rounded-xl bg-slate-900/90 hover:bg-rose-500/20 border border-slate-800 text-slate-400 hover:text-rose-400 transition-colors shadow-lg backdrop-blur-md"
            title="Close Whiteboard"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Floating Whiteboard Toolbar */}
        <WhiteboardToolbar roomId={activeRoomId} />

        {/* Real-time Collaborative Interactive Canvas */}
        <WhiteboardCanvas roomId={activeRoomId} />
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

        {Object.entries(remoteStreams).map(([id, streamObj]) => (
          <div key={id} className="h-32 w-48 shrink-0 lg:h-40 lg:w-full">
            <VideoTile
              stream={streamObj?.stream || streamObj}
              userName={streamObj?.user?.name || `User ${id}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}