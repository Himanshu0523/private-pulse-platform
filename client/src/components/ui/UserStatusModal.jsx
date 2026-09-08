import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import apiClient from '@/services/axios';
import { useSocket } from '@/hooks/useSocket';
import toast from 'react-hot-toast';
import { X, Check, Smile, ShieldAlert, Clock, CircleDot } from 'lucide-react';

const STATUS_OPTIONS = [
  { id: 'online', label: 'Online', color: 'bg-emerald-500', icon: CircleDot, desc: 'Available for chats and calls' },
  { id: 'away', label: 'Away', color: 'bg-amber-500', icon: Clock, desc: 'Temporarily away from keyboard' },
  { id: 'busy', label: 'Do Not Disturb', color: 'bg-rose-500', icon: ShieldAlert, desc: 'Mute popups and notifications' },
  { id: 'offline', label: 'Invisible', color: 'bg-slate-400', icon: CircleDot, desc: 'Appear offline to others' },
];

const PRESET_CUSTOM_STATUSES = [
  '💻 In a deep focus session',
  '🎧 Listening to music',
  '☕ Coffee break',
  '🌴 On vacation',
  '🚗 Commuting',
  '🗓️ In a team meeting',
];

function UserStatusModalContent({ onClose }) {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const socket = useSocket();

  const [selectedStatus, setSelectedStatus] = useState(user?.status || 'online');
  const [customStatus, setCustomStatus] = useState(user?.customStatus || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await apiClient.put('/users/status', {
        status: selectedStatus,
        customStatus: customStatus.trim(),
      });
      if (res.data?.user) {
        setUser({ ...user, ...res.data.user });
      } else if (res.data?.status) {
        setUser({ ...user, status: res.data.status, customStatus: customStatus.trim() });
      }

      socket?.emit('presence:update', { status: selectedStatus });
      toast.success('Status updated successfully');
      onClose();
    } catch (err) {
      console.error('Failed to update status:', err);
      toast.error(err?.response?.data?.message || 'Failed to update status');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-surface/95 dark:bg-surface/95 border border-border/80 rounded-2xl shadow-2xl backdrop-blur-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/80 bg-surface2/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/15 text-primary border border-primary/20">
              <Smile className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-text text-base">Set User Status</h3>
              <p className="text-xs text-muted">Update your presence & custom status message</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-text hover:bg-surface2 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5">
          {/* Custom Status Input */}
          <div>
            <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-2">
              Custom Status Message
            </label>
            <div className="relative">
              <input
                type="text"
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
                placeholder="What's on your mind? (e.g. 🎧 In deep focus)"
                maxLength={80}
                className="w-full bg-background border border-border/80 rounded-xl px-3.5 py-2.5 text-sm text-text placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
              />
              {customStatus && (
                <button
                  type="button"
                  onClick={() => setCustomStatus('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text text-xs"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Presets */}
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {PRESET_CUSTOM_STATUSES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCustomStatus(preset)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                    customStatus === preset
                      ? 'bg-primary/20 border-primary/40 text-primary font-medium'
                      : 'bg-surface2/60 border-border/60 text-muted hover:text-text hover:bg-surface2'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Status Options */}
          <div>
            <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-2">
              Presence Status
            </label>
            <div className="space-y-2">
              {STATUS_OPTIONS.map((opt) => {
                const IconComponent = opt.icon;
                const isSelected = selectedStatus === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedStatus(opt.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-primary/10 border-primary/40 text-text shadow-sm'
                        : 'bg-surface2/40 border-border/60 hover:bg-surface2/80 text-muted hover:text-text'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <IconComponent className={`w-4 h-4 text-text`} />
                        <span className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full ${opt.color} ring-2 ring-surface`} />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-text">{opt.label}</div>
                        <div className="text-xs text-muted">{opt.desc}</div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-primary shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-border/80 bg-surface2/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-muted hover:text-text hover:bg-surface2 transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-primary hover:bg-primaryHover text-white shadow-md disabled:opacity-50 transition-all flex items-center gap-1.5"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UserStatusModal({ isOpen, onClose }) {
  if (!isOpen) return null;
  return <UserStatusModalContent onClose={onClose} />;
}
