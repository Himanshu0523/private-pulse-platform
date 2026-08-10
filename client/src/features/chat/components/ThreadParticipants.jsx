import { useState, useEffect } from 'react';
import { useSocket } from '@/hooks/useSocket';

export default function ThreadParticipants({ threadId }) {
  const socket = useSocket();
  const [participants, setParticipants] = useState([]);

  useEffect(() => {
    if (!socket || !threadId) return;

    // Hypothetical event: when a user joins the thread room, server broadcasts updated presence
    const handlePresence = (data) => {
      setParticipants(data.participants || []);
    };

    socket.on('thread:presence', handlePresence);

    // Request presence
    socket.emit('thread:getPresence', { threadId });

    return () => socket.off('thread:presence', handlePresence);
  }, [socket, threadId]);

  if (participants.length === 0) return null;

  return (
    <div className="flex items-center gap-1 text-xs text-gray-500">
      {participants.slice(0, 3).map((user) => (
        <img
          key={user.id}
          src={user.avatar || '/default-avatar.png'}
          alt={user.displayName}
          className="w-4 h-4 rounded-full"
          title={user.displayName}
        />
      ))}
      {participants.length > 3 && (
        <span className="text-xs">+{participants.length - 3}</span>
      )}
      <span className="ml-1">viewing</span>
    </div>
  );
}