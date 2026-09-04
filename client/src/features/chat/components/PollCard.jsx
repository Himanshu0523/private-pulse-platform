import { useState, useEffect, useCallback } from 'react';
import { BarChart3, Lock, Clock, Users, CheckCircle2, Circle, CheckSquare, Square } from 'lucide-react';
import apiClient from '@/services/axios';
import { useAuthStore } from '@/store/authStore';
import { useSocket } from '@/hooks/useSocket';

/**
 * PollCard — Renders an interactive poll in the message stream.
 * Supports real-time vote updates via Socket.IO 'poll:updated' events.
 */
export default function PollCard({ pollId, conversationId, initialPoll }) {
  const [poll, setPoll] = useState(initialPoll || null);
  const [selected, setSelected] = useState([]);   // selected option _ids
  const [voting, setVoting] = useState(false);
  const socket = useSocket();
  const user = useAuthStore(s => s.user);
  const userId = user?._id || user?.id;

  // Load poll if not provided
  useEffect(() => {
    if (!initialPoll && pollId) {
      apiClient.get(`/polls/${pollId}`)
        .then(r => setPoll(r.data))
        .catch(console.error);
    }
  }, [pollId, initialPoll]);

  // Real-time update via socket
  useEffect(() => {
    if (!socket || !poll) return;
    const handler = (updated) => {
      if (updated._id === (poll._id || pollId)) {
        setPoll(updated);
      }
    };
    socket.on('poll:updated', handler);
    return () => socket.off('poll:updated', handler);
  }, [socket, poll, pollId]);

  // Determine which options the current user has voted on
  const myVotedOptionIds = poll?.options
    ?.filter(o => o.votes?.includes(userId) || o.votes?.some(v => v === userId || v?._id === userId || v?.toString() === userId?.toString()))
    .map(o => o._id) || [];

  const hasVoted = myVotedOptionIds.length > 0;
  const isClosed = poll?.isClosed;
  const isExpired = poll?.endsAt && new Date() > new Date(poll.endsAt);
  const showResults = isClosed || isExpired || hasVoted;
  const totalVotes = poll?.options?.reduce((s, o) => s + (o.votes?.length || 0), 0) || 0;

  const toggleOption = (optId) => {
    if (showResults || isClosed || isExpired) return;
    if (poll.allowMultiple) {
      setSelected(prev => prev.includes(optId) ? prev.filter(id => id !== optId) : [...prev, optId]);
    } else {
      setSelected([optId]);
    }
  };

  const submitVote = useCallback(async () => {
    if (!selected.length || voting) return;
    setVoting(true);
    try {
      socket?.emit('poll:vote', { pollId: poll._id, optionIds: selected });
      // Also HTTP fallback
      const { data } = await apiClient.post(`/polls/${poll._id}/vote`, { optionIds: selected });
      setPoll(data);
      setSelected([]);
    } catch (err) {
      console.error('Vote error:', err);
    } finally {
      setVoting(false);
    }
  }, [selected, voting, poll, socket]);

  const closePoll = async () => {
    try {
      socket?.emit('poll:close', { pollId: poll._id });
      await apiClient.patch(`/polls/${poll._id}/close`);
    } catch (err) {
      console.error('Close poll error:', err);
    }
  };

  if (!poll) {
    return (
      <div className="animate-pulse bg-surface2/40 rounded-xl h-24 border border-border/50" />
    );
  }

  const isCreator = poll.creator?._id === userId || poll.creator?.toString() === userId?.toString();

  return (
    <div className="bg-background border border-border/80 rounded-2xl overflow-hidden shadow-sm min-w-[280px] max-w-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-4 pt-4 pb-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 p-1.5 rounded-lg bg-indigo-500/10 shrink-0">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text leading-snug">{poll.question}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-[11px] text-muted flex items-center gap-1">
                <Users className="w-3 h-3" /> {totalVotes} vote{totalVotes !== 1 ? 's' : ''}
              </span>
              {poll.allowMultiple && (
                <span className="text-[11px] text-muted flex items-center gap-1">
                  <CheckSquare className="w-3 h-3" /> Multi-choice
                </span>
              )}
              {poll.isAnonymous && (
                <span className="text-[11px] text-muted flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Anonymous
                </span>
              )}
              {poll.endsAt && (
                <span className={`text-[11px] flex items-center gap-1 ${isExpired ? 'text-red-400' : 'text-muted'}`}>
                  <Clock className="w-3 h-3" />
                  {isExpired ? 'Expired' : `Ends ${new Date(poll.endsAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`}
                </span>
              )}
              {isClosed && (
                <span className="text-[11px] text-orange-400 font-semibold">Closed</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Options */}
      <div className="px-4 pb-3 space-y-2 mt-1">
        {poll.options.map((opt) => {
          const voteCount = opt.votes?.length || 0;
          const pct = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isMyVote = myVotedOptionIds.includes(opt._id);
          const isSelected = selected.includes(opt._id);
          const Checkbox = poll.allowMultiple
            ? (isMyVote || isSelected) ? CheckSquare : Square
            : (isMyVote || isSelected) ? CheckCircle2 : Circle;

          return (
            <button
              key={opt._id}
              type="button"
              onClick={() => toggleOption(opt._id)}
              disabled={showResults || isClosed || isExpired}
              className={`w-full text-left rounded-xl border transition-all duration-200 overflow-hidden relative ${
                showResults ? 'cursor-default' : 'cursor-pointer hover:border-indigo-500/50'
              } ${
                isMyVote
                  ? 'border-indigo-500/60 bg-indigo-500/8'
                  : isSelected
                    ? 'border-indigo-500/40 bg-indigo-500/5'
                    : 'border-border/60 bg-surface2/30'
              }`}
            >
              {/* Result bar behind */}
              {showResults && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-700 rounded-xl ${isMyVote ? 'bg-indigo-500/15' : 'bg-surface2/60'}`}
                  style={{ width: `${pct}%` }}
                />
              )}

              <div className="relative flex items-center gap-2.5 px-3 py-2.5">
                <Checkbox className={`w-4 h-4 shrink-0 ${isMyVote || isSelected ? 'text-indigo-400' : 'text-muted'}`} />
                <span className="flex-1 text-sm text-text font-medium truncate">{opt.text}</span>
                {showResults && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs text-muted">{voteCount}</span>
                    <span className={`text-xs font-bold min-w-[35px] text-right ${isMyVote ? 'text-indigo-400' : 'text-muted'}`}>
                      {pct}%
                    </span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer actions */}
      <div className="px-4 pb-4 flex items-center gap-2">
        {!showResults && !isClosed && !isExpired && (
          <button
            type="button"
            onClick={submitVote}
            disabled={!selected.length || voting}
            className="flex-1 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold transition-all disabled:opacity-50 shadow-sm"
          >
            {voting ? 'Voting...' : '🗳️ Vote'}
          </button>
        )}

        {showResults && !isClosed && !isExpired && (
          <span className="text-xs text-muted italic">You voted · Results live</span>
        )}

        {isCreator && !isClosed && !isExpired && (
          <button
            type="button"
            onClick={closePoll}
            className="px-3 py-2 rounded-xl border border-border text-xs text-muted hover:text-red-400 hover:border-red-500/30 transition-all"
          >
            Close poll
          </button>
        )}
      </div>
    </div>
  );
}
