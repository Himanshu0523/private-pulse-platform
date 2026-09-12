import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  PenTool,
  MessageSquare,
  Users,
  FolderLock,
  FileText,
  Smile,
  Disc,
  PhoneOff,
} from 'lucide-react';
import { clsx } from 'clsx';

export default function ControlBar({
  isMuted,
  toggleMute,
  isVideoOff,
  toggleVideo,
  onEndCall,
  unreadChats = 0,
  chatOpen = false,
  onToggleChat,
  participantsOpen = false,
  onToggleParticipants,
  filesOpen = false,
  onToggleFiles,
  notesOpen = false,
  onToggleNotes,
  isSharingScreen = false,
  onShareScreen,
  isWhiteboardActive = false,
  onWhiteboard,
  isRecording = false,
  onRecord,
  onToggleReactions,
}) {
  const btnBase =
    'relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl transition-all duration-200 border';
  const btnDefault =
    'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:text-white hover:bg-slate-700/80 hover:border-slate-600 hover:scale-105';
  const btnActive =
    'bg-rose-500/20 border-rose-500/40 text-rose-400 hover:bg-rose-500/30';
  const btnHighlighted =
    'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30';

  return (
    <div className="flex w-full items-center justify-center border-t border-slate-800 bg-slate-900/95 backdrop-blur-xl p-3 sm:p-4 z-40">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {/* Audio Toggle */}
        <button
          onClick={toggleMute}
          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          className={clsx(btnBase, isMuted ? btnActive : btnDefault)}
        >
          {isMuted ? (
            <MicOff className="h-5 w-5" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </button>

        {/* Video Toggle */}
        <button
          onClick={toggleVideo}
          title={isVideoOff ? 'Start camera' : 'Stop camera'}
          className={clsx(btnBase, isVideoOff ? btnActive : btnDefault)}
        >
          {isVideoOff ? (
            <VideoOff className="h-5 w-5" />
          ) : (
            <Video className="h-5 w-5" />
          )}
        </button>

        <div className="hidden sm:block h-6 w-px bg-slate-800 mx-0.5" />

        {/* Screen Share */}
        {onShareScreen && (
          <button
            onClick={onShareScreen}
            title={isSharingScreen ? 'Stop screen share' : 'Share screen'}
            className={clsx(
              btnBase,
              isSharingScreen ? btnHighlighted : btnDefault
            )}
          >
            <MonitorUp className="h-5 w-5" />
          </button>
        )}

        {/* Whiteboard */}
        {onWhiteboard && (
          <button
            onClick={onWhiteboard}
            title="Collaborative Whiteboard"
            className={clsx(
              btnBase,
              isWhiteboardActive ? btnHighlighted : btnDefault
            )}
          >
            <PenTool className="h-5 w-5" />
          </button>
        )}

        {/* Chat */}
        {onToggleChat && (
          <button
            onClick={onToggleChat}
            title="In-meeting Chat"
            className={clsx(btnBase, chatOpen ? btnHighlighted : btnDefault)}
          >
            <MessageSquare className="h-5 w-5" />
            {unreadChats > 0 && !chatOpen && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-bold text-white shadow-md animate-pulse">
                {unreadChats > 9 ? '9+' : unreadChats}
              </span>
            )}
          </button>
        )}

        {/* Participants */}
        {onToggleParticipants && (
          <button
            onClick={onToggleParticipants}
            title="Participants"
            className={clsx(
              btnBase,
              participantsOpen ? btnHighlighted : btnDefault
            )}
          >
            <Users className="h-5 w-5" />
          </button>
        )}

        {/* Shared Files */}
        {onToggleFiles && (
          <button
            onClick={onToggleFiles}
            title="Meeting Files"
            className={clsx(btnBase, filesOpen ? btnHighlighted : btnDefault)}
          >
            <FolderLock className="h-5 w-5" />
          </button>
        )}

        {/* Meeting Notes */}
        {onToggleNotes && (
          <button
            onClick={onToggleNotes}
            title="Shared Meeting Notes"
            className={clsx(btnBase, notesOpen ? btnHighlighted : btnDefault)}
          >
            <FileText className="h-5 w-5" />
          </button>
        )}

        {/* Reactions Emoji Picker */}
        {onToggleReactions && (
          <button
            onClick={onToggleReactions}
            title="Reactions"
            className={clsx(btnBase, btnDefault)}
          >
            <Smile className="h-5 w-5" />
          </button>
        )}

        {/* Recording Toggle */}
        {onRecord && (
          <button
            onClick={onRecord}
            title={isRecording ? 'Recording active' : 'Record meeting'}
            className={clsx(
              btnBase,
              isRecording
                ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-600/40 animate-pulse'
                : btnDefault
            )}
          >
            <Disc className="h-5 w-5" />
          </button>
        )}

        <div className="hidden sm:block h-6 w-px bg-slate-800 mx-0.5" />

        {/* Leave / End Meeting */}
        <button
          onClick={onEndCall}
          title="Leave Meeting"
          className={clsx(
            btnBase,
            'bg-rose-600 hover:bg-rose-500 border-rose-500 text-white shadow-lg shadow-rose-600/30 hover:scale-105'
          )}
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}