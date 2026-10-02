import React, { useState } from 'react';
import apiClient from '@/services/axios';
import { useAuthStore } from '@/store/authStore';
import { usePresenceStore } from '@/store/presenceStore';
import { X } from 'lucide-react';

const DEFAULT_EMOJIS = ['💬', '🚀', '💻', '☕', '🎯', '🌴', '🎧', '⚡', '🤒', '✈️'];

const MODES = [
  { id: 'online',  label: 'Online',          dot: 'bg-emerald-500' },
  { id: 'away',    label: 'Away',            dot: 'bg-amber-400'   },
  { id: 'busy',    label: 'Do not disturb',  dot: 'bg-rose-500'    },
  { id: 'offline', label: 'Invisible',       dot: 'bg-gray-400'    },
];

export default function CustomStatusModal({ isOpen, onClose }) {
  const user    = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const setPresence = usePresenceStore((s) => s.setUserStatus);

  const [selectedEmoji, setSelectedEmoji] = useState('💬');
  const [statusText,    setStatusText]    = useState(user?.customStatus || '');
  const [statusMode,    setStatusMode]    = useState(user?.status || 'online');
  const [loading,       setLoading]       = useState(false);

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
      if (data.user) setUser(data.user);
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
      if (data.user) setUser(data.user);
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
      <div className="w-full max-w-md bg-[var(--pulse-surface)] border border-[var(--pulse-border-subtle)] rounded-2xl p-6 shadow-2xl text-[var(--pulse-text)] animate-in fade-in zoom-in-95 duration-150">

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--pulse-border-subtle)]">
          <h3 className="text-base font-semibold text-[var(--pulse-text)]">Set your status</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text)] hover:bg-[var(--pulse-surface-hover)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-5 pt-4">

          {/* Emoji picker */}
          <div>
            <label className="block text-xs font-semibold text-[var(--pulse-text-secondary)] uppercase tracking-wider mb-2">
              Pick an icon
            </label>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_EMOJIS.map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => setSelectedEmoji(emoji)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-all cursor-pointer ${
                    selectedEmoji === emoji
                      ? 'bg-[var(--pulse-primary)] ring-2 ring-[var(--pulse-primary)]/40 scale-105'
                      : 'bg-[var(--pulse-surface-hover)] hover:bg-[var(--pulse-border-subtle)]'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Status text */}
          <div>
            <label className="block text-xs font-semibold text-[var(--pulse-text-secondary)] uppercase tracking-wider mb-2">
              What are you up to?
            </label>
            <div className="flex items-center bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)] rounded-xl px-3 py-2.5 focus-within:border-[var(--pulse-primary)] focus-within:ring-1 focus-within:ring-[var(--pulse-primary)]/30 transition-all">
              <span className="text-xl mr-2 shrink-0">{selectedEmoji}</span>
              <input
                type="text"
                maxLength={80}
                placeholder="e.g. In a meeting, Heads down, On a break…"
                value={statusText}
                onChange={(e) => setStatusText(e.target.value)}
                className="w-full bg-transparent text-sm text-[var(--pulse-text)] placeholder:text-[var(--pulse-text-secondary)] focus:outline-none"
              />
            </div>
          </div>

          {/* Availability */}
          <div>
            <label className="block text-xs font-semibold text-[var(--pulse-text-secondary)] uppercase tracking-wider mb-2">
              Availability
            </label>
            <div className="grid grid-cols-2 gap-2">
              {MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setStatusMode(mode.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    statusMode === mode.id
                      ? 'bg-[var(--pulse-surface-hover)] border border-[var(--pulse-primary)]/60 text-[var(--pulse-text)]'
                      : 'bg-[var(--pulse-surface-hover)]/50 border border-[var(--pulse-border-subtle)] text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text)] hover:border-[var(--pulse-border-subtle)]'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${mode.dot}`} />
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-[var(--pulse-border-subtle)]">
            {user?.customStatus ? (
              <button
                type="button"
                onClick={handleClear}
                disabled={loading}
                className="text-xs text-rose-400 hover:text-rose-300 font-medium transition-colors cursor-pointer"
              >
                Clear status
              </button>
            ) : (
              <div />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[var(--pulse-text-secondary)] hover:text-[var(--pulse-text)] bg-[var(--pulse-surface-hover)] hover:bg-[var(--pulse-border-subtle)] rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-xs font-semibold text-white bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] active:scale-95 rounded-xl shadow-lg shadow-[var(--pulse-primary)]/20 transition-all disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
}
