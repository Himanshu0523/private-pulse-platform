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
    'relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-[10px] transition-all duration-150 border cursor-pointer';
  const btnDefault =
    'bg-[var(--pulse-surface-elevated)] border-[var(--pulse-border)] text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text-primary)] hover:bg-[var(--pulse-surface-hover)] hover:border-[var(--pulse-border-strong)]';
  const btnDangerTint =
    'bg-[var(--pulse-danger)]/15 border-[var(--pulse-danger)]/40 text-[var(--pulse-danger)] hover:bg-[var(--pulse-danger)]/25';
  const btnHighlighted =
    'bg-[var(--pulse-primary)] border-[var(--pulse-primary-hover)] text-white shadow-sm shadow-[var(--pulse-primary)]/25';

  return (
    <div className="flex w-full items-center justify-center pb-4 pt-2 px-3 z-40">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-4 py-2.5 rounded-[16px] bg-[var(--pulse-surface-elevated)]/85 backdrop-blur-[18px] border border-[var(--pulse-border)] shadow-lg shadow-black/25">
        {/* Audio Toggle */}
        <button
          onClick={toggleMute}
          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          className={clsx(btnBase, isMuted ? btnDangerTint : btnDefault)}
        >
          {isMuted ? (
            <MicOff className="h-4.5 w-4.5" />
          ) : (
            <Mic className="h-4.5 w-4.5" />
          )}
        </button>

        {/* Video Toggle */}
        <button
          onClick={toggleVideo}
          title={isVideoOff ? 'Start camera' : 'Stop camera'}
          className={clsx(btnBase, isVideoOff ? btnDangerTint : btnDefault)}
        >
          {isVideoOff ? (
            <VideoOff className="h-4.5 w-4.5" />
          ) : (
            <Video className="h-4.5 w-4.5" />
          )}
        </button>

        <div className="hidden sm:block h-5 w-px bg-[var(--pulse-border-subtle)] mx-0.5" />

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
            <MonitorUp className="h-4.5 w-4.5" />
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
            <PenTool className="h-4.5 w-4.5" />
          </button>
        )}

        {/* Chat */}
        {onToggleChat && (
          <button
            onClick={onToggleChat}
            title="In-meeting Chat"
            className={clsx(btnBase, chatOpen ? btnHighlighted : btnDefault)}
          >
            <MessageSquare className="h-4.5 w-4.5" />
            {unreadChats > 0 && !chatOpen && (
              <span className="absolute -right-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--pulse-primary)] text-[10px] font-bold text-white shadow-xs">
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
            <Users className="h-4.5 w-4.5" />
          </button>
        )}

        {/* Shared Files */}
        {onToggleFiles && (
          <button
            onClick={onToggleFiles}
            title="Meeting Files"
            className={clsx(btnBase, filesOpen ? btnHighlighted : btnDefault)}
          >
            <FolderLock className="h-4.5 w-4.5" />
          </button>
        )}

        {/* Meeting Notes */}
        {onToggleNotes && (
          <button
            onClick={onToggleNotes}
            title="Shared Meeting Notes"
            className={clsx(btnBase, notesOpen ? btnHighlighted : btnDefault)}
          >
            <FileText className="h-4.5 w-4.5" />
          </button>
        )}

        {/* Reactions Emoji Picker */}
        {onToggleReactions && (
          <button
            onClick={onToggleReactions}
            title="Reactions"
            className={clsx(btnBase, btnDefault)}
          >
            <Smile className="h-4.5 w-4.5" />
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
                ? 'bg-[var(--pulse-danger)] border-[var(--pulse-danger)] text-white shadow-xs pulse-signal-active'
                : btnDefault
            )}
          >
            <Disc className="h-4.5 w-4.5" />
          </button>
        )}

        <div className="hidden sm:block h-5 w-px bg-[var(--pulse-border-subtle)] mx-0.5" />

        {/* Leave / End Meeting */}
        <button
          onClick={onEndCall}
          title="Leave Meeting"
          className={clsx(
            btnBase,
            'bg-[var(--pulse-danger)] hover:bg-[var(--pulse-danger)]/90 border-[var(--pulse-danger)] text-white shadow-xs'
          )}
        >
          <PhoneOff className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  );
}