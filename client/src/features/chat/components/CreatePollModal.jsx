import { useState } from 'react';
import { X, Plus, Trash2, BarChart3, CheckSquare, Clock, Eye, EyeOff } from 'lucide-react';
import apiClient from '@/services/axios';

/**
 * CreatePollModal — Modal for composing and posting a new poll to a conversation.
 */
export default function CreatePollModal({ conversationId, onClose, onCreated }) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [endsAt, setEndsAt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addOption = () => {
    if (options.length < 10) setOptions([...options, '']);
  };

  const removeOption = (i) => {
    if (options.length <= 2) return;
    setOptions(options.filter((_, idx) => idx !== i));
  };

  const updateOption = (i, val) => {
    setOptions(options.map((o, idx) => (idx === i ? val : o)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedOptions = options.map(o => o.trim()).filter(Boolean);
    if (!question.trim()) return setError('Question is required.');
    if (trimmedOptions.length < 2) return setError('At least 2 non-empty options are required.');

    setLoading(true);
    try {
      const { data } = await apiClient.post('/polls', {
        conversationId,
        question: question.trim(),
        options: trimmedOptions,
        allowMultiple,
        isAnonymous,
        endsAt: endsAt || null,
      });
      onCreated(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create poll.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md bg-surface/95 dark:bg-surface/95 border border-border/80 rounded-2xl shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/80 bg-surface2/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text">Create Poll or Survey</h2>
              <p className="text-[11px] text-muted">Gather instant feedback in real time</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-surface text-muted hover:text-text transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Question */}
          <div>
            <label className="block text-xs font-semibold text-muted mb-1.5 uppercase tracking-wider">
              Question *
            </label>
            <input
              type="text"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="What do you want to ask?"
              maxLength={500}
              className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
              autoFocus
            />
          </div>

          {/* Options */}
          <div>
            <label className="block text-xs font-semibold text-muted mb-1.5 uppercase tracking-wider">
              Options * ({options.length}/10)
            </label>
            <div className="space-y-2">
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs text-muted w-5 text-center shrink-0">{i + 1}.</span>
                  <input
                    type="text"
                    value={opt}
                    onChange={e => updateOption(i, e.target.value)}
                    placeholder={`Option ${i + 1}`}
                    maxLength={200}
                    className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-muted/50 focus:outline-none focus:border-indigo-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(i)}
                    disabled={options.length <= 2}
                    className="p-1.5 rounded-lg text-muted hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            {options.length < 10 && (
              <button
                type="button"
                onClick={addOption}
                className="mt-2 flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add option
              </button>
            )}
          </div>

          {/* Settings */}
          <div className="space-y-2.5 pt-1">
            <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">Settings</label>

            <label className="flex items-center gap-3 cursor-pointer group">
              <div
                onClick={() => setAllowMultiple(!allowMultiple)}
                className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${allowMultiple ? 'bg-indigo-500' : 'bg-border'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${allowMultiple ? 'translate-x-4' : ''}`} />
              </div>
              <div>
                <p className="text-sm text-text font-medium flex items-center gap-1.5">
                  <CheckSquare className="w-3.5 h-3.5 text-indigo-400" />
                  Multiple choice
                </p>
                <p className="text-xs text-muted">Allow selecting more than one option</p>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer group">
              <div
                onClick={() => setIsAnonymous(!isAnonymous)}
                className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${isAnonymous ? 'bg-indigo-500' : 'bg-border'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${isAnonymous ? 'translate-x-4' : ''}`} />
              </div>
              <div>
                <p className="text-sm text-text font-medium flex items-center gap-1.5">
                  {isAnonymous ? <EyeOff className="w-3.5 h-3.5 text-indigo-400" /> : <Eye className="w-3.5 h-3.5 text-indigo-400" />}
                  Anonymous votes
                </p>
                <p className="text-xs text-muted">Voter identities stay hidden</p>
              </div>
            </label>

            <div>
              <p className="text-sm text-text font-medium flex items-center gap-1.5 mb-1">
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                Poll deadline (optional)
              </p>
              <input
                type="datetime-local"
                value={endsAt}
                onChange={e => setEndsAt(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-indigo-500 transition-all w-full"
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-border text-sm text-muted hover:text-text hover:bg-surface2 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold transition-all disabled:opacity-60 shadow-sm"
            >
              {loading ? 'Creating...' : '🗳️ Create Poll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
