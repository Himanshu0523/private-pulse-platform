// import {
//   MicrophoneIcon,
//   VideoCameraIcon,
//   PhoneXMarkIcon,
//   ChatBubbleLeftRightIcon,
//   UserGroupIcon,
//   FaceSmileIcon,
//   Cog6ToothIcon,
//   ArrowUpTrayIcon,
//   PencilSquareIcon,
// } from '@heroicons/react/24/outline';

// export default function ControlBar({
//   isMuted,
//   toggleMute,
//   isVideoOff,
//   toggleVideo,
//   onEndCall,
//   onToggleChat,
//   unreadChats,
//   onToggleParticipants,
//   onToggleReactions,
//   onShareScreen,
//   onWhiteboard,
//   onMore,
// }) {
//   const btnClass = (active) =>
//     `p-3 rounded-full ${active ? 'bg-red-500 text-white' : 'bg-gray-700 text-white hover:bg-gray-600'}`;

//   return (
//     <div className="absolute bottom-0 left-0 right-0 flex justify-center pb-4">
//       <div className="flex items-center gap-3 bg-gray-900/80 backdrop-blur-sm px-4 py-2 rounded-full">
//         <button onClick={toggleMute} className={btnClass(isMuted)} title="Toggle mute">
//           <MicrophoneIcon className="h-6 w-6" />
//         </button>
//         <button onClick={toggleVideo} className={btnClass(isVideoOff)} title="Toggle video">
//           <VideoCameraIcon className="h-6 w-6" />
//         </button>
//         <button onClick={onShareScreen} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="Share screen">
//           <ArrowUpTrayIcon className="h-6 w-6" />
//         </button>
//         <button onClick={onWhiteboard} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="Whiteboard">
//           <PencilSquareIcon className="h-6 w-6" />
//         </button>
//         <button onClick={onToggleChat} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600 relative" title="Chat">
//           <ChatBubbleLeftRightIcon className="h-6 w-6" />
//           {unreadChats > 0 && (
//             <span className="absolute -top-1 -right-1 bg-red-500 text-xs rounded-full w-4 h-4 flex items-center justify-center">
//               {unreadChats}
//             </span>
//           )}
//         </button>
//         <button onClick={onToggleParticipants} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="Participants">
//           <UserGroupIcon className="h-6 w-6" />
//         </button>
//         <button onClick={onToggleReactions} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="Reactions">
//           <FaceSmileIcon className="h-6 w-6" />
//         </button>
//         <button onClick={onMore} className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600" title="More">
//           <Cog6ToothIcon className="h-6 w-6" />
//         </button>
//         <button onClick={onEndCall} className="bg-red-600 text-white p-3 rounded-full hover:bg-red-700" title="Leave">
//           <PhoneXMarkIcon className="h-6 w-6" />
//         </button>
//       </div>
//     </div>
//   );
// }


import { Mic, MicOff, Video, VideoOff, MessageSquare, Users, PhoneOff } from 'lucide-react';
import { clsx } from 'clsx';

export default function ControlBar({
  isMuted,
  toggleMute,
  isVideoOff,
  toggleVideo,
  onEndCall,
  onToggleChat,
  onToggleParticipants,
  unreadChats
}) {
  
  // Reusable button style using your semantic tokens
  const btnBase = "relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full transition-all duration-200";
  const btnDefault = "bg-surface2 text-text hover:bg-border";
  const btnActive = "bg-red-500/15 text-red-500 hover:bg-red-500/25";

  return (
    <div className="flex w-full items-center justify-center border-t border-border bg-surface p-4 sm:p-6">
      <div className="flex items-center gap-3 sm:gap-4">
        
        {/* Audio Toggle */}
        <button 
          onClick={toggleMute} 
          className={clsx(btnBase, isMuted ? btnActive : btnDefault)}
        >
          {isMuted ? <MicOff className="h-5 w-5 sm:h-6 sm:w-6" /> : <Mic className="h-5 w-5 sm:h-6 sm:w-6" />}
        </button>

        {/* Video Toggle */}
        <button 
          onClick={toggleVideo} 
          className={clsx(btnBase, isVideoOff ? btnActive : btnDefault)}
        >
          {isVideoOff ? <VideoOff className="h-5 w-5 sm:h-6 sm:w-6" /> : <Video className="h-5 w-5 sm:h-6 sm:w-6" />}
        </button>

        {/* Participants */}
        <button 
          onClick={onToggleParticipants} 
          className={clsx(btnBase, btnDefault)}
        >
          <Users className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>

        {/* Chat */}
        <button 
          onClick={onToggleChat} 
          className={clsx(btnBase, btnDefault)}
        >
          <MessageSquare className="h-5 w-5 sm:h-6 sm:w-6" />
          {unreadChats > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white shadow-md">
              {unreadChats > 9 ? '9+' : unreadChats}
            </span>
          )}
        </button>

        {/* Leave Meeting (Always red) */}
        <button 
          onClick={onEndCall} 
          className={clsx(btnBase, "ml-2 bg-red-500 text-white shadow-lg shadow-red-500/30 hover:bg-red-600 hover:scale-105")}
        >
          <PhoneOff className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>

      </div>
    </div>
  );
}