import VideoTile from './VideoTile';
import { Volume2, Pin } from 'lucide-react';

export default function SpeakerView({
  localStream,
  remoteStreams = {},
  activeSpeakerId = 'local',
  pinnedSpeakerId,
  onPinSpeaker,
}) {
  const effectiveSpeakerId = pinnedSpeakerId || activeSpeakerId;

  const activeStreamObj =
    effectiveSpeakerId === 'local'
      ? { stream: localStream, user: { name: 'You (Local)' } }
      : remoteStreams[effectiveSpeakerId];

  const otherEntries = Object.entries(remoteStreams).filter(
    ([id]) => id !== effectiveSpeakerId
  );

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-slate-950 p-2 sm:p-4">
      {/* Main Active Speaker Area */}
      <div className="relative flex-1 overflow-hidden rounded-3xl border border-indigo-500/30 bg-slate-900 shadow-2xl">
        {/* Active Speaker Ring Banner */}
        <div className="absolute top-4 left-4 z-30 flex items-center gap-2 rounded-2xl border border-indigo-500/30 bg-slate-900/90 px-3.5 py-1.5 backdrop-blur-xl shadow-lg">
          <Volume2 className="h-4 w-4 animate-pulse text-indigo-400" />
          <span className="text-xs font-bold text-white">
            {effectiveSpeakerId === 'local' ? 'You are speaking' : activeStreamObj?.user?.name || `Speaker (${effectiveSpeakerId})`}
          </span>
          {pinnedSpeakerId && (
            <span className="flex items-center gap-1 rounded-md bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
              <Pin className="h-3 w-3" /> Pinned
            </span>
          )}
        </div>

        {activeStreamObj ? (
          <VideoTile
            stream={activeStreamObj.stream || activeStreamObj}
            userName={effectiveSpeakerId === 'local' ? 'You' : activeStreamObj.user?.name || `User ${effectiveSpeakerId}`}
            isLocal={effectiveSpeakerId === 'local'}
            large
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-500">
            <span className="text-sm font-medium">Waiting for speaker stream...</span>
          </div>
        )}
      </div>

      {/* Horizontal Bottom Filmstrip Thumbnail Carousel */}
      <div className="mt-3 flex h-32 w-full gap-3 overflow-x-auto rounded-2xl border border-slate-800/80 bg-slate-900/80 p-2 backdrop-blur-xl">
        {/* Show Local Stream in Filmstrip if not main speaker */}
        {localStream && effectiveSpeakerId !== 'local' && (
          <div className="relative h-full w-44 shrink-0 overflow-hidden rounded-xl border border-slate-800 hover:border-indigo-500/50 transition-colors">
            <VideoTile stream={localStream} userName="You" isLocal muted />
            <button
              onClick={() => onPinSpeaker && onPinSpeaker('local')}
              className="absolute top-2 right-2 z-20 rounded-lg bg-slate-900/80 p-1 text-slate-400 hover:text-white backdrop-blur-md"
              title="Pin your video"
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Remote Streams */}
        {otherEntries.map(([id, streamObj]) => (
          <div key={id} className="relative h-full w-44 shrink-0 overflow-hidden rounded-xl border border-slate-800 hover:border-indigo-500/50 transition-colors">
            <VideoTile
              stream={streamObj?.stream || streamObj}
              userName={streamObj?.user?.name || `User ${id}`}
            />
            <button
              onClick={() => onPinSpeaker && onPinSpeaker(id)}
              className="absolute top-2 right-2 z-20 rounded-lg bg-slate-900/80 p-1 text-slate-400 hover:text-white backdrop-blur-md"
              title="Pin video"
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
