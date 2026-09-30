import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWhiteboardSocket } from '@/features/whiteboard/hooks/useWhiteboardSocket';
import { useWhiteboardStore } from '@/features/whiteboard/store/whiteboardStore';
import WhiteboardCanvas from '@/features/whiteboard/components/WhiteboardCanvas';
import WhiteboardToolbar from '@/features/whiteboard/components/WhiteboardToolbar';
import {
  ArrowLeft,
  Share2,
  Check,
  Users,
  Plus,
  Radio,
  Sparkles,
  Layers,
} from 'lucide-react';

export default function WhiteboardPage() {
  const { whiteboardId } = useParams();
  const navigate = useNavigate();

  // If no roomId is in the URL, default to 'general'
  const activeRoomId = whiteboardId || 'general';
  useWhiteboardSocket(activeRoomId);

  const collaborators = useWhiteboardStore((s) => s.collaborators);

  const [copied, setCopied] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [customRoomCode, setCustomRoomCode] = useState('');

  const handleCopyLink = () => {
    const url = `${window.location.origin}/whiteboard/${activeRoomId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCreateOrJoinRoom = (e) => {
    e.preventDefault();
    const clean = customRoomCode.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (clean) {
      navigate(`/whiteboard/${clean}`);
      setShowRoomModal(false);
      setCustomRoomCode('');
    }
  };

  const handleNewInstantBoard = () => {
    const randomId = 'wb-' + Math.random().toString(36).substring(2, 9);
    navigate(`/whiteboard/${randomId}`);
    setShowRoomModal(false);
  };

  const collaboratorCount = Math.max(1, collaborators.size + 1);

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-[#090B0E] flex flex-col select-none font-sans">
      {/* Top Navigation Header */}
      <header className="h-14 px-4 border-b border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)]/90 backdrop-blur-md flex items-center justify-between z-40 text-[var(--pulse-text-primary)] shrink-0">
        {/* Left Side: Back & Board Info */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-all"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Dashboard</span>
          </button>

          <div className="h-4 w-px bg-slate-800" />

          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-600/20 text-indigo-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold tracking-tight">Collaborative Whiteboard</h1>
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-mono font-medium text-indigo-300 uppercase">
                  Room: {activeRoomId}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Status, Share & Rooms */}
        <div className="flex items-center gap-2.5">
          {/* Live indicator */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
            <Radio className="w-3 h-3 animate-pulse" />
            <span className="hidden sm:inline">Live Synced</span>
          </div>

          {/* Collaborator Counter */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium"
            title={`${collaboratorCount} participant(s) in this board`}
          >
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span>{collaboratorCount}</span>
          </div>

          {/* Share Button */}
          <button
            onClick={handleCopyLink}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
              copied
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200 hover:text-white'
            }`}
            title="Share board link"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link Copied!' : 'Share Board'}</span>
          </button>

          {/* Switch / New Board Button */}
          <button
            onClick={() => setShowRoomModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-md shadow-indigo-600/30 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Switch Board</span>
          </button>
        </div>
      </header>

      {/* Main Canvas with Interactive Drawing Area */}
      <div className="flex-1 relative overflow-hidden">
        <WhiteboardToolbar roomId={activeRoomId} />
        <WhiteboardCanvas roomId={activeRoomId} />
      </div>

      {/* Modal to Switch / Create Room */}
      {showRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl text-white">
            <div className="flex items-center gap-2 mb-2 text-indigo-400">
              <Sparkles className="w-5 h-5" />
              <h2 className="text-lg font-semibold text-white">Whiteboard Rooms</h2>
            </div>
            <p className="text-xs text-slate-400 mb-6">
              Create an instant private board or join an existing session with your team room code.
            </p>

            <div className="space-y-4">
              <button
                onClick={handleNewInstantBoard}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Generate Instant Whiteboard
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-800" />
                <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">or join by code</span>
                <div className="h-px flex-1 bg-slate-800" />
              </div>

              <form onSubmit={handleCreateOrJoinRoom} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Room Code
                  </label>
                  <input
                    type="text"
                    value={customRoomCode}
                    onChange={(e) => setCustomRoomCode(e.target.value)}
                    placeholder="e.g. design-sprint, project-alpha"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRoomModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!customRoomCode.trim()}
                    className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 disabled:opacity-50 transition-colors"
                  >
                    Join Room
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}