import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createInstantRoom, joinRoom, getOrCreatePersonalRoom } from '@/features/rooms/api/rooms';

export default function RoomsLobby() {
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState({
    create: false,
    personal: false,
    join: false,
  });
  const navigate = useNavigate();

  const handleCreateInstant = async () => {
    setLoading((s) => ({ ...s, create: true }));
    setError('');
    try {
      const { room } = await createInstantRoom();
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create room');
    } finally {
      setLoading((s) => ({ ...s, create: false }));
    }
  };

  const handlePersonalRoom = async () => {
    setLoading((s) => ({ ...s, personal: true }));
    setError('');
    try {
      const { room } = await getOrCreatePersonalRoom();
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not get personal room');
    } finally {
      setLoading((s) => ({ ...s, personal: false }));
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!roomCode.trim()) return;
    setLoading((s) => ({ ...s, join: true }));
    setError('');
    try {
      const { room } = await joinRoom(roomCode.trim().toUpperCase());
      navigate(`/room/${room.roomCode}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid code or room full');
    } finally {
      setLoading((s) => ({ ...s, join: false }));
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 text-gray-900 dark:text-gray-100">
      <h1 className="mb-6 text-3xl font-bold text-gray-900 dark:text-white">Collaboration Rooms</h1>

      {/* Instant & Personal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <button
          onClick={handleCreateInstant}
          disabled={loading.create}
          className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800 disabled:opacity-50"
        >
          <span className="text-4xl mb-2">⚡</span>
          <span className="font-semibold">{loading.create ? 'Creating...' : 'Start Instant Meeting'}</span>
        </button>
        <button
          onClick={handlePersonalRoom}
          disabled={loading.personal}
          className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800 disabled:opacity-50"
        >
          <span className="text-4xl mb-2">🏠</span>
          <span className="font-semibold">{loading.personal ? 'Loading...' : 'My Personal Room'}</span>
        </button>
      </div>

      {/* Join by code */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <h2 className="text-lg font-semibold mb-4">Join a Room</h2>
        <form onSubmit={handleJoin} className="flex gap-3">
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
            placeholder="Enter room code"
            maxLength={8}
            className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-center uppercase tracking-widest text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400"
          />
          <button
            type="submit"
            disabled={loading.join}
            className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white transition hover:bg-blue-700 active:scale-95 disabled:opacity-50"
          >
            {loading.join ? 'Joining...' : 'Join'}
          </button>
        </form>
      </div>
      {error && <p className="mt-4 text-center text-red-500 dark:text-red-400">{error}</p>}
    </div>
  );
}