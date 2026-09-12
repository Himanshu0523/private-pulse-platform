import React, { useState } from 'react';
import apiClient from '@/services/axios';
import { useAuthStore } from '@/store/authStore';
import { usePresenceStore } from '@/store/presenceStore';

const DEFAULT_EMOJIS = ['💬', '🚀', '💻', '☕', '🎯', '🌴', '🎧', '⚡', '🤒', '✈️'];

export default function CustomStatusModal({ isOpen, onClose }) {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const setPresence = usePresenceStore((state) => state.setUserStatus);

  const [selectedEmoji, setSelectedEmoji] = useState('💬');
  const [statusText, setStatusText] = useState(user?.customStatus || '');
  const [statusMode, setStatusMode] = useState(user?.status || 'online');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fullStatus = statusText ? `${selectedEmoji} ${statusText}` : '';
      const { data } = await apiClient.patch('/users/status', {
        status: statusMode,
        customStatus: fullStatus,
      });

      if (data.user) {
        setUser(data.user);
      }
      setPresence(user?._id, statusMode);
      onClose();
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.patch('/users/status', {
        status: 'online',
        customStatus: '',
      });
      if (data.user) {
        setUser(data.user);
      }
      setStatusText('');
      setPresence(user?._id, 'online');
      onClose();
    } catch (err) {
      console.error('Failed to clear status:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl text-slate-100 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <h3 className="text-lg font-semibold text-white">Set a custom status</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors text-xl font-bold"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-5 pt-4">
          {/* Quick Emoji Bar */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
              Choose Icon
            </label>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_EMOJIS.map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => setSelectedEmoji(emoji)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-all ${
                    selectedEmoji === emoji
                      ? 'bg-indigo-600 ring-2 ring-indigo-400 scale-105'
                      : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Status Message Text */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
              Status Message
            </label>
            <div className="flex items-center bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2.5 focus-within:border-indigo-500 transition-colors">
              <span className="text-xl mr-2">{selectedEmoji}</span>
              <input
                type="text"
                maxLength={80}
                placeholder="What's on your mind? (e.g. Focus time, Travelling)"
                value={statusText}
                onChange={(e) => setStatusText(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Availability Mode */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
              Availability
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'online', label: 'Online', color: 'bg-emerald-500' },
                { id: 'away', label: 'Away', color: 'bg-amber-500' },
                { id: 'busy', label: 'Do Not Disturb', color: 'bg-rose-500' },
                { id: 'offline', label: 'Invisible', color: 'bg-slate-500' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setStatusMode(mode.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    statusMode === mode.id
                      ? 'bg-slate-800 border border-indigo-500/80 text-white'
                      : 'bg-slate-800/40 border border-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${mode.color}`} />
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            {user?.customStatus ? (
              <button
                type="button"
                onClick={handleClear}
                disabled={loading}
                className="text-xs text-rose-400 hover:text-rose-300 font-medium transition-colors"
              >
                Clear Status
              </button>
            ) : (
              <div />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 active:scale-95 rounded-xl shadow-lg shadow-indigo-500/20 transition-all disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Status'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
