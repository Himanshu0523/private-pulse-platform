import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRoom, joinRoom } from '../api/rooms';

export function useCreateRoom() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleCreate = async () => {
    setLoading(true);
    setError(null);
    try {
      const { room } = await createRoom();
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  return { handleCreate, loading, error };
}

export function useJoinRoom() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleJoin = async (roomCode) => {
    if (!roomCode.trim()) return setError('Enter a room code');
    setLoading(true);
    setError(null);
    try {
      const { room } = await joinRoom(roomCode.trim().toUpperCase());
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Room not found or full');
    } finally {
      setLoading(false);
    }
  };

  return { handleJoin, loading, error };
}