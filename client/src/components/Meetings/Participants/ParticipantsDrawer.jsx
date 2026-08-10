// import useParticipants from '@/hooks/useParticipants';
// import { useAuth } from '@/hooks/useAuth';
// import {
//   HandRaisedIcon,
//   MicrophoneIcon,
//   VideoCameraIcon,
//   XMarkIcon,
// } from '@heroicons/react/24/outline';

// export default function ParticipantsDrawer({ roomCode, isOpen, onClose }) {
//   const { participants, hostId, muteParticipant, removeParticipant, raiseHand, lowerHand } =
//     useParticipants(roomCode);
//   const { user } = useAuth();

//   if (!isOpen) return null;

//   return (
//     <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl flex flex-col z-30">
//       <div className="flex items-center justify-between p-4 border-b">
//         <h3 className="font-semibold">Participants ({participants.length})</h3>
//         <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
//           ✕
//         </button>
//       </div>
//       <div className="flex-1 overflow-y-auto p-4">
//         {participants.map((p) => (
//           <div key={p.user._id} className="flex items-center gap-3 py-2">
//             <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-medium">
//               {p.user.displayName?.[0]}
//             </div>
//             <div className="flex-1">
//               <div className="flex items-center gap-1">
//                 <span className="text-sm font-medium">{p.user.displayName}</span>
//                 {p.user._id === hostId && (
//                   <span className="text-xs bg-blue-100 text-blue-800 px-1 rounded">Host</span>
//                 )}
//                 {p.handRaised && <HandRaisedIcon className="h-4 w-4 text-yellow-500" />}
//               </div>
//             </div>
//             <div className="flex gap-1">
//               {p.muted && <MicrophoneIcon className="h-4 w-4 text-red-500" />}
//               {p.videoOff && <VideoCameraIcon className="h-4 w-4 text-red-500" />}
//               {hostId === user?.id && p.user._id !== user?.id && (
//                 <button onClick={() => removeParticipant(p.user._id)} className="text-red-500 hover:text-red-700">
//                   <XMarkIcon className="h-4 w-4" />
//                 </button>
//               )}
//             </div>
//           </div>
//         ))}
//       </div>
//       <div className="border-t p-3">
//         {hostId === user?.id && (
//           <div className="flex gap-2">
//             <button className="text-sm bg-gray-100 rounded px-3 py-1 hover:bg-gray-200">Mute All</button>
//             <button className="text-sm bg-gray-100 rounded px-3 py-1 hover:bg-gray-200">Unmute All</button>
//           </div>
//         )}
//         <button onClick={raiseHand} className="text-sm mt-2 text-blue-600 hover:underline">
//           Raise Hand
//         </button>
//       </div>
//     </div>
//   );
// }


import { X, Users, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { clsx } from 'clsx';
import ParticipantItem from './ParticipantItem';

export default function ParticipantsDrawer({ 
  isOpen, 
  onClose, 
  participants = [], 
  waitingUsers = [],
  hostId, 
  currentUserId, 
  onMute, 
  onRemove,
  onMuteAll,
  onAdmit,
  onAdmitAll,
  onReject
}) {
  const [activeTab, setActiveTab] = useState('in-call'); // 'in-call' | 'waiting'
  
  const currentUserIsHost = currentUserId === hostId;
  const showWaitingRoom = currentUserIsHost && waitingUsers.length > 0;

  // Animation classes
  const drawerClasses = isOpen ? "translate-x-0 shadow-2xl" : "translate-x-full";

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity md:hidden"
          onClick={onClose}
        />
      )}

      {/* Drawer Container */}
      <div className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-surface transition-all duration-300 sm:w-80 md:w-96 ${drawerClasses}`}>
        
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2 text-text">
            <Users className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-text">
              Participants ({participants.length})
            </h3>
          </div>
          <button 
            onClick={onClose}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Host Tabs (Only shown if host has waiting users) */}
        {showWaitingRoom && (
          <div className="flex gap-2 border-b border-border p-2 bg-background">
            <button
              onClick={() => setActiveTab('in-call')}
              className={clsx(
                "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                activeTab === 'in-call' ? "bg-surface2 text-text" : "text-muted hover:text-text"
              )}
            >
              In Call ({participants.length})
            </button>
            <button
              onClick={() => setActiveTab('waiting')}
              className={clsx(
                "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                activeTab === 'waiting' ? "bg-red-500/10 text-red-500" : "text-muted hover:text-red-400"
              )}
            >
              Waiting ({waitingUsers.length})
            </button>
          </div>
        )}

        {/* Content Area */}
        <div className="flex flex-1 flex-col overflow-y-auto bg-background p-2">
          
          {/* IN CALL TAB */}
          {activeTab === 'in-call' && (
            <div className="space-y-1">
              {participants.map(p => (
                <ParticipantItem 
                  key={p.id}
                  participant={p}
                  isMe={p.id === currentUserId}
                  isHost={p.id === hostId}
                  currentUserIsHost={currentUserIsHost}
                  onMute={onMute}
                  onRemove={onRemove}
                />
              ))}
            </div>
          )}

          {/* WAITING ROOM TAB */}
          {activeTab === 'waiting' && showWaitingRoom && (
            <div className="space-y-3 p-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">Action Required</span>
                <button onClick={onAdmitAll} className="text-xs font-medium text-primary hover:underline">
                  Admit All
                </button>
              </div>
              
              {waitingUsers.map(user => (
                <div key={user.id} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <ShieldAlert className="h-5 w-5 text-yellow-500" />
                    <span className="text-sm font-semibold text-text">{user.displayName}</span>
                  </div>
                  <div className="flex gap-2 mt-1">
                    <button 
                      onClick={() => onAdmit(user.id)}
                      className="flex-1 rounded-lg bg-primary/10 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                    >
                      Admit
                    </button>
                    <button 
                      onClick={() => onReject(user.id)}
                      className="flex-1 rounded-lg bg-surface2 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-red-500/10 hover:text-red-500"
                    >
                      Deny
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Host Actions */}
        {currentUserIsHost && activeTab === 'in-call' && (
          <div className="border-t border-border bg-surface p-4">
            <button 
              onClick={onMuteAll}
              className="w-full rounded-xl border border-border bg-surface2 py-2.5 text-sm font-semibold text-text transition-all hover:bg-border active:scale-[0.98]"
            >
              Mute All Participants
            </button>
            <p className="mt-2 text-center text-[10px] text-muted">
              Participants will be able to unmute themselves.
            </p>
          </div>
        )}

      </div>
    </>
  );
}