import { useState, useEffect } from 'react';
import { useSocket } from './useSocket';
import { getRoom } from '@/features/rooms/api/rooms';

export default function useParticipants(roomCode) {
  const socket = useSocket();
  const [participants, setParticipants] = useState([]);
  const [hostId, setHostId] = useState(null);

  useEffect(() => {
    if (!roomCode) return;
    getRoom(roomCode).then((room) => {
      setParticipants(room.participants || []);
      setHostId(room.host?._id || room.host);
    });
  }, [roomCode]);

  useEffect(() => {
    if (!socket) return;

    const handleUpdate = (updatedRoom) => {
      if (updatedRoom.participants) setParticipants(updatedRoom.participants);
      if (updatedRoom.host) setHostId(updatedRoom.host._id || updatedRoom.host);
    };

    socket.on('room-updated', handleUpdate);
    return () => socket.off('room-updated', handleUpdate);
  }, [socket]);

  const muteParticipant = (userId) => socket.emit('mute-participant', { roomCode, userId });
  const removeParticipant = (userId) => socket.emit('remove-participant', { roomCode, userId });
  const raiseHand = () => socket.emit('raise-hand', roomCode);
  const lowerHand = (userId) => socket.emit('lower-hand', { roomCode, userId });

  return { participants, hostId, muteParticipant, removeParticipant, raiseHand, lowerHand };
}