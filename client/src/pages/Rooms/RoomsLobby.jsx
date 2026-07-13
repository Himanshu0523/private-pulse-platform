import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createInstantRoom, joinRoom, getOrCreatePersonalRoom } from '@/features/rooms/api/rooms';

export default function RoomsLobby() {
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState({ create: false, personal: false, join: false });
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
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Collaboration Rooms</h1>

      {/* Instant & Personal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <button
          onClick={handleCreateInstant}
          disabled={loading.create}
          className="flex flex-col items-center justify-center rounded-xl border bg-white p-6 shadow-sm hover:shadow-md disabled:opacity-50"
        >
          <span className="text-4xl mb-2">⚡</span>
          <span className="font-semibold">{loading.create ? 'Creating...' : 'Start Instant Meeting'}</span>
        </button>
        <button
          onClick={handlePersonalRoom}
          disabled={loading.personal}
          className="flex flex-col items-center justify-center rounded-xl border bg-white p-6 shadow-sm hover:shadow-md disabled:opacity-50"
        >
          <span className="text-4xl mb-2">🏠</span>
          <span className="font-semibold">{loading.personal ? 'Loading...' : 'My Personal Room'}</span>
        </button>
      </div>

      {/* Join by code */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">Join a Room</h2>
        <form onSubmit={handleJoin} className="flex gap-3">
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
            placeholder="Enter room code"
            maxLength={8}
            className="flex-1 rounded-lg border px-3 py-2 uppercase tracking-widest text-center"
          />
          <button
            type="submit"
            disabled={loading.join}
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading.join ? 'Joining...' : 'Join'}
          </button>
        </form>
      </div>
      {error && <p className="mt-4 text-center text-red-500">{error}</p>}
    </div>
  );
}