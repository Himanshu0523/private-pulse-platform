import { useState, useEffect, useCallback } from 'react';
import { getRoom, leaveRoom } from '@/features/rooms/api/rooms';
import { useSocket } from '@/hooks/useSocket';
import { useAuth } from '@/hooks/useAuth';

/**
 * Hook to join and synchronise a room.
 * @param {string} roomCode
 * @returns {{ room, loading, error, isHost, handleLeave }}
 */
export function useRoom(roomCode) {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const socket = useSocket();
  const { user } = useAuth();

  // 1. Fetch initial room data from REST API
  useEffect(() => {
    if (!roomCode) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLoading(true);
      getRoom(roomCode)
        .then((data) => {
          if (active) setRoom(data);
        })
        .catch((err) => {
          if (active) setError(err.response?.data?.message || 'Failed to load room');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });
    return () => {
      active = false;
    };
  }, [roomCode]);

  // 2. Join the socket room and listen for updates
  useEffect(() => {
    if (!socket || !roomCode || loading) return;

    socket.emit('join-room', roomCode);

    const onRoomUpdated = (updatedRoom) => setRoom(updatedRoom);
    const onSettingsUpdated = (newSettings) => {
      setRoom((prev) =>
        prev ? { ...prev, settings: { ...prev.settings, ...newSettings } } : prev
      );
    };

    socket.on('room-updated', onRoomUpdated);
    socket.on('room-settings-updated', onSettingsUpdated);

    return () => {
      socket.emit('leave-room', roomCode);
      socket.off('room-updated', onRoomUpdated);
      socket.off('room-settings-updated', onSettingsUpdated);
    };
  }, [socket, roomCode, loading]);

  const isHost = user && room?.host?._id === user.id;

  const handleLeave = useCallback(async () => {
    await leaveRoom(roomCode);
    setRoom(null);
  }, [roomCode]);

  return { room, loading, error, isHost, handleLeave };
}