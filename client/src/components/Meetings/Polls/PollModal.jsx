import { useState } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { useAuth } from '@/hooks/useAuth';
import { BarChart2, Plus, Trash2, CheckCircle2, X, Send } from 'lucide-react';

export function PollCreateModal({ roomCode, onClose }) {
  const socket = useSocket();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [multiple, setMultiple] = useState(false);
  const [anonymous, setAnonymous] = useState(false);

  const addOption = () => {
    if (options.length < 6) setOptions([...options, '']);
  };

  const updateOption = (index, value) => {
    const newOpts = [...options];
    newOpts[index] = value;
    setOptions(newOpts);
  };

  const removeOption = (index) => {
    if (options.length > 2) setOptions(options.filter((_, i) => i !== index));
  };

  const launch = () => {
    if (!question.trim() || options.some((o) => !o.trim())) return;
    socket?.emit('launch-poll', {
      roomCode,
      poll: {
        question: question.trim(),
        options: options.filter((o) => o.trim()),
        multiple,
        anonymous,
        createdAt: new Date().toISOString(),
      },
    });
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="flex w-full max-w-lg flex-col gap-5 rounded-3xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <BarChart2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Create Live Poll</h2>
              <p className="text-xs text-slate-400">Gather instant feedback from meeting attendees</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Question Field */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-300">Poll Question</label>
          <input
            type="text"
            placeholder="e.g. Should we approve the Q4 design system migration?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Options List */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-slate-300">Poll Options</label>
          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                placeholder={`Option ${idx + 1}`}
                value={opt}
                onChange={(e) => updateOption(idx, e.target.value)}
                className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              {options.length > 2 && (
                <button
                  onClick={() => removeOption(idx)}
                  className="p-2 text-slate-500 hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}

          {options.length < 6 && (
            <button
              onClick={addOption}
              className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 w-fit"
            >
              <Plus className="h-4 w-4" /> Add Option
            </button>
          )}
        </div>

        {/* Checkbox Options */}
        <div className="flex flex-col gap-2 border-t border-slate-800 pt-3">
          <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={multiple}
              onChange={() => setMultiple(!multiple)}
              className="h-4 w-4 rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-0"
            />
            Allow multiple selections
          </label>
          <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={() => setAnonymous(!anonymous)}
              className="h-4 w-4 rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-0"
            />
            Anonymous responses
          </label>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={launch}
            disabled={!question.trim() || options.some((o) => !o.trim())}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50 transition-all shadow-lg shadow-indigo-600/30"
          >
            <Send className="h-3.5 w-3.5" /> Launch Poll
          </button>
        </div>
      </div>
    </div>
  );
}

export function PollVoteWidget({ poll, roomCode, onClose }) {
  const [selected, setSelected] = useState(poll.multiple ? [] : null);
  const [hasVoted, setHasVoted] = useState(false);
  const socket = useSocket();
  const { user } = useAuth();

  const totalVotes = (poll.votes || []).length || 1;

  const toggleOption = (idx) => {
    if (poll.multiple) {
      setSelected((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
    } else {
      setSelected(idx);
    }
  };

  const submitVote = () => {
    if (selected === null || (Array.isArray(selected) && selected.length === 0)) return;
    socket?.emit('submit-vote', {
      roomCode,
      pollId: poll._id,
      selected: Array.isArray(selected) ? selected : [selected],
      userId: user?.id,
    });
    setHasVoted(true);
  };

  return (
    <div className="fixed bottom-20 right-6 z-50 flex w-88 flex-col gap-3 rounded-3xl border border-slate-700/80 bg-slate-900/95 p-5 text-xs text-slate-100 shadow-2xl backdrop-blur-2xl animate-scaleUp">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-4 w-4 text-indigo-400" />
          <span className="font-bold text-white">Live Poll</span>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <h3 className="font-semibold text-slate-100 text-sm leading-snug">{poll.question}</h3>

      {/* Options List / Results */}
      <div className="flex flex-col gap-2.5 my-1">
        {poll.options.map((opt, idx) => {
          const voteCount = (poll.votes || []).filter((v) => v.selected?.includes(idx)).length;
          const percentage = Math.round((voteCount / totalVotes) * 100);

          return (
            <div
              key={idx}
              onClick={() => !hasVoted && toggleOption(idx)}
              className={`relative overflow-hidden rounded-xl border p-3 transition-all ${
                !hasVoted ? 'cursor-pointer hover:border-indigo-500/60' : ''
              } ${
                (poll.multiple ? selected?.includes(idx) : selected === idx)
                  ? 'border-indigo-500 bg-indigo-600/10'
                  : 'border-slate-800 bg-slate-950/60'
              }`}
            >
              {/* Animated Progress Bar fill */}
              {hasVoted && (
                <div
                  className="absolute inset-y-0 left-0 bg-indigo-600/20 transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {!hasVoted && (
                    <input
                      type={poll.multiple ? 'checkbox' : 'radio'}
                      checked={poll.multiple ? selected.includes(idx) : selected === idx}
                      onChange={() => toggleOption(idx)}
                      className="h-4 w-4 rounded border-slate-700 text-indigo-600 focus:ring-0"
                    />
                  )}
                  <span className="font-medium text-slate-200">{opt}</span>
                </div>

                {hasVoted && (
                  <span className="font-mono text-xs font-bold text-indigo-400">{percentage}%</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      {!hasVoted ? (
        <button
          onClick={submitVote}
          disabled={selected === null || (Array.isArray(selected) && selected.length === 0)}
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50 transition-all shadow-md shadow-indigo-600/30"
        >
          <CheckCircle2 className="h-4 w-4" /> Submit Vote
        </button>
      ) : (
        <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-2">
          <span>Vote Submitted</span>
          <span className="font-semibold text-indigo-400">{totalVotes} Total Votes</span>
        </div>
      )}
    </div>
  );
}