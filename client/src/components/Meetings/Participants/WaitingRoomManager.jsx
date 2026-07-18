import { useState, useEffect } from 'react';
import { useSocket } from '@/hooks/useSocket';

export default function WaitingRoomManager({ roomCode }) {
  const socket = useSocket();
  const [waiting, setWaiting] = useState([]);

  useEffect(() => {
    if (!socket) return;
    socket.on('waiting-update', (users) => setWaiting(users));
    return () => socket.off('waiting-update');
  }, [socket]);

  const admit = (userId) => socket.emit('admit-from-waiting', { roomCode, userId });
  const admitAll = () => socket.emit('admit-all', { roomCode });
  const remove = (userId) => socket.emit('remove-from-waiting', { roomCode, userId });

  if (waiting.length === 0) return null;

  return (
    <div className="absolute top-16 right-4 bg-white rounded-xl shadow-xl p-4 w-64 z-50">
      <h4 className="font-semibold mb-2">Waiting Room ({waiting.length})</h4>
      {waiting.map(user => (
        <div key={user._id} className="flex items-center justify-between py-1">
          <span className="text-sm">{user.displayName}</span>
          <div className="flex gap-1">
            <button onClick={() => admit(user._id)} className="text-green-600 text-xs">Admit</button>
            <button onClick={() => remove(user._id)} className="text-red-500 text-xs">Remove</button>
          </div>
        </div>
      ))}
      <button onClick={admitAll} className="mt-2 w-full text-sm text-blue-600 hover:underline">Admit all</button>
    </div>
  );
}