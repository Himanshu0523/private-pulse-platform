import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createInstantRoom, joinRoom, getOrCreatePersonalRoom } from '@/features/rooms/api/rooms';
import { Sparkles, Zap, Home, LogIn } from 'lucide-react';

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
    <div className="max-w-2xl mx-auto p-4 sm:p-6 text-text animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="mb-6 sm:mb-8 space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5" /> Meeting Lobby
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text">
          Collaboration Rooms
        </h1>
        <p className="text-xs sm:text-sm text-muted">
          Start an instant meeting, jump into your personal space, or enter a code to join.
        </p>
      </div>

      {/* Instant & Personal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 sm:mb-8">
        <button
          onClick={handleCreateInstant}
          disabled={loading.create}
          className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-surface/50 dark:bg-surface2/50 backdrop-blur-xl p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:bg-surface/70 dark:hover:bg-surface2/70 text-text disabled:opacity-50 group"
        >
          <div className="h-12 w-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <Zap className="h-6 w-6" />
          </div>
          <span className="font-semibold text-sm sm:text-base">{loading.create ? 'Creating...' : 'Start Instant Meeting'}</span>
        </button>
        <button
          onClick={handlePersonalRoom}
          disabled={loading.personal}
          className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-surface/50 dark:bg-surface2/50 backdrop-blur-xl p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:bg-surface/70 dark:hover:bg-surface2/70 text-text disabled:opacity-50 group"
        >
          <div className="h-12 w-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <Home className="h-6 w-6" />
          </div>
          <span className="font-semibold text-sm sm:text-base">{loading.personal ? 'Loading...' : 'My Personal Room'}</span>
        </button>
      </div>

      {/* Join by code */}
      <div className="rounded-2xl border border-border/60 bg-surface/50 dark:bg-surface2/50 backdrop-blur-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold mb-4 text-text flex items-center gap-2">
          <LogIn className="h-5 w-5 text-primary" /> Join a Room
        </h2>
        <form onSubmit={handleJoin} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
            placeholder="Enter room code"
            maxLength={8}
            className="flex-1 rounded-xl border border-border/60 bg-surface2/60 dark:bg-surface/60 px-3.5 py-2.5 text-center uppercase tracking-widest text-text placeholder:text-muted focus:border-primary focus:outline-none text-sm font-mono"
          />
          <button
            type="submit"
            disabled={loading.join}
            className="rounded-xl bg-primary px-6 py-2.5 font-semibold text-white transition hover:bg-primaryHover active:scale-95 disabled:opacity-50 text-sm flex items-center justify-center gap-2"
          >
            <LogIn className="h-4 w-4" />
            {loading.join ? 'Joining...' : 'Join Room'}
          </button>
        </form>
      </div>
      {error && <p className="mt-4 text-center text-red-500 text-sm font-medium">{error}</p>}
    </div>
  );
}