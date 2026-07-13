import {
  MicrophoneIcon,
  VideoCameraIcon,
  PhoneXMarkIcon,
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  FaceSmileIcon,
  Cog6ToothIcon,
  ArrowUpTrayIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline';

export default function ControlBar({
  isMuted,
  toggleMute,
  isVideoOff,
  toggleVideo,
  onEndCall,
  onToggleChat,
  unreadChats,
  onToggleParticipants,
  onToggleReactions,
  onShareScreen,
  onWhiteboard,
  onMore,
}) {
  const btnClass = (active) =>
    `p-3 rounded-full ${active ? 'bg-red-500 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'}`;

  return (
    <div className="absolute bottom-0 left-0 right-0 flex justify-center pb-4">
      <div className="flex items-center gap-3 bg-gray-900/80 backdrop-blur-sm px-4 py-2 rounded-full">
        <button onClick={toggleMute} className={btnClass(isMuted)} title="Toggle mute">
          <MicrophoneIcon className="h-6 w-6" />
        </button>
        <button onClick={toggleVideo} className={btnClass(isVideoOff)} title="Toggle video">
          <VideoCameraIcon className="h-6 w-6" />
        </button>
        <button onClick={onShareScreen} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="Share screen">
          <ArrowUpTrayIcon className="h-6 w-6" />
        </button>
        <button onClick={onWhiteboard} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="Whiteboard">
          <PencilSquareIcon className="h-6 w-6" />
        </button>
        <button onClick={onToggleChat} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600 relative" title="Chat">
          <ChatBubbleLeftRightIcon className="h-6 w-6" />
          {unreadChats > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-xs rounded-full w-4 h-4 flex items-center justify-center">
              {unreadChats}
            </span>
          )}
        </button>
        <button onClick={onToggleParticipants} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="Participants">
          <UserGroupIcon className="h-6 w-6" />
        </button>
        <button onClick={onToggleReactions} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="Reactions">
          <FaceSmileIcon className="h-6 w-6" />
        </button>
        <button onClick={onMore} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="More">
          <Cog6ToothIcon className="h-6 w-6" />
        </button>
        <button onClick={onEndCall} className="bg-red-600 text-white p-3 rounded-full hover:bg-red-700" title="Leave">
          <PhoneXMarkIcon className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}