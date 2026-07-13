import useParticipants from '@/hooks/useParticipants';
import { useAuth } from '@/hooks/useAuth';
import {
  HandRaisedIcon,
  MicrophoneIcon,
  VideoCameraIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

export default function ParticipantsDrawer({ roomCode, isOpen, onClose }) {
  const { participants, hostId, muteParticipant, removeParticipant, raiseHand, lowerHand } =
    useParticipants(roomCode);
  const { user } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl flex flex-col z-30">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-semibold">Participants ({participants.length})</h3>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {participants.map((p) => (
          <div key={p.user._id} className="flex items-center gap-3 py-2">
            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-medium">
              {p.user.displayName?.[0]}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-1">
                <span className="text-sm font-medium">{p.user.displayName}</span>
                {p.user._id === hostId && (
                  <span className="text-xs bg-blue-100 text-blue-800 px-1 rounded">Host</span>
                )}
                {p.handRaised && <HandRaisedIcon className="h-4 w-4 text-yellow-500" />}
              </div>
            </div>
            <div className="flex gap-1">
              {p.muted && <MicrophoneIcon className="h-4 w-4 text-red-500" />}
              {p.videoOff && <VideoCameraIcon className="h-4 w-4 text-red-500" />}
              {hostId === user?.id && p.user._id !== user?.id && (
                <button onClick={() => removeParticipant(p.user._id)} className="text-red-500 hover:text-red-700">
                  <XMarkIcon className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t p-3">
        {hostId === user?.id && (
          <div className="flex gap-2">
            <button className="text-sm bg-gray-100 rounded px-3 py-1 hover:bg-gray-200">Mute All</button>
            <button className="text-sm bg-gray-100 rounded px-3 py-1 hover:bg-gray-200">Unmute All</button>
          </div>
        )}
        <button onClick={raiseHand} className="text-sm mt-2 text-blue-600 hover:underline">
          Raise Hand
        </button>
      </div>
    </div>
  );
}