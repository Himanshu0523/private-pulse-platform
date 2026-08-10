import { useState, useEffect } from 'react';
import { updateRoomSettings, getRoom } from '@/features/rooms/api/rooms';
import { useSocket } from '@/hooks/useSocket';
import { useToast } from '@/context/ToastContext';
import {
  Shield,
  Lock,
  Unlock,
  VolumeX,
  VideoOff,
  Users,
  Key,
  Share2,
  MessageSquare,
  PenTool,
  Save,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';

export default function HostControls({ roomCode, initialSettings = {}, onClose }) {
  const [settings, setSettings] = useState({
    allowScreenShare: true,
    allowWhiteboard: true,
    allowChat: true,
    locked: false,
    muteOnEntry: false,
    videoOffOnEntry: false,
    waitingRoom: false,
    passcode: '',
    ...initialSettings,
  });
  const [passcodeInput, setPasscodeInput] = useState(initialSettings?.passcode || '');
  const [savingKey, setSavingKey] = useState(null);
  const [savingPasscode, setSavingPasscode] = useState(false);
  const socket = useSocket();
  const { showToast } = useToast();

  // Load existing room settings if initialSettings was partial
  useEffect(() => {
    if (roomCode) {
      getRoom(roomCode)
        .then((data) => {
          if (data?.settings) {
            setSettings((prev) => ({ ...prev, ...data.settings }));
            setPasscodeInput(data.settings.passcode || '');
          }
        })
        .catch((err) => console.error('Failed to load room settings:', err));
    }
  }, [roomCode]);

  // Listen for setting changes from other sockets or server updates
  useEffect(() => {
    if (!socket || !roomCode) return;

    const handleUpdated = (updatedSettings) => {
      setSettings((prev) => ({ ...prev, ...updatedSettings }));
      if (updatedSettings.passcode !== undefined) {
        setPasscodeInput(updatedSettings.passcode);
      }
    };

    socket.on('room-settings-updated', handleUpdated);
    return () => {
      socket.off('room-settings-updated', handleUpdated);
    };
  }, [socket, roomCode]);

  const toggleSetting = async (key) => {
    const newValue = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: newValue }));
    setSavingKey(key);

    try {
      await updateRoomSettings(roomCode, { settings: { [key]: newValue } });
      socket?.emit('host-controls-changed', roomCode, { [key]: newValue });
      showToast(`Updated ${formatKeyName(key)}`, 'success');
    } catch (err) {
      setSettings((prev) => ({ ...prev, [key]: !newValue }));
      showToast(err.response?.data?.message || 'Failed to update setting', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const handleSavePasscode = async () => {
    setSavingPasscode(true);
    try {
      await updateRoomSettings(roomCode, { settings: { passcode: passcodeInput.trim() } });
      setSettings((prev) => ({ ...prev, passcode: passcodeInput.trim() }));
      socket?.emit('host-controls-changed', roomCode, { passcode: passcodeInput.trim() });
      showToast(
        passcodeInput.trim() ? 'Meeting passcode set!' : 'Meeting passcode removed',
        'success'
      );
    } catch (err) {
      showToast('Failed to update passcode', 'error');
    } finally {
      setSavingPasscode(false);
    }
  };

  const formatKeyName = (key) => {
    const names = {
      allowScreenShare: 'Screen Sharing',
      allowWhiteboard: 'Whiteboard',
      allowChat: 'In-meeting Chat',
      locked: 'Room Lock',
      muteOnEntry: 'Mute on Entry',
      videoOffOnEntry: 'Video Off on Entry',
      waitingRoom: 'Waiting Room',
    };
    return names[key] || key;
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 sm:p-6 shadow-2xl space-y-5 sm:space-y-6 text-slate-900 dark:text-slate-100 max-w-md w-full max-h-[85vh] sm:max-h-[90vh] overflow-y-auto custom-scrollbar transition-all">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5 sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm z-10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 sm:p-2.5 rounded-xl bg-indigo-500/10 text-indigo-500 shrink-0">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold tracking-tight">Host Controls</h3>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              Manage room security & participant permissions
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-95"
            aria-label="Close"
          >
            ✕
          </button>
        )}
      </div>

      {/* Security Section */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-indigo-500" /> Security & Access
        </h4>

        {/* Lock Room */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            {settings.locked ? (
              <Lock className="h-4 w-4 text-red-500" />
            ) : (
              <Unlock className="h-4 w-4 text-slate-400" />
            )}
            <div>
              <p className="text-sm font-semibold">Lock Room</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Prevent new participants from joining
              </p>
            </div>
          </div>
          <button
            onClick={() => toggleSetting('locked')}
            disabled={savingKey === 'locked'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.locked ? 'bg-red-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.locked ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Waiting Room */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <Users className="h-4 w-4 text-purple-500" />
            <div>
              <p className="text-sm font-semibold">Waiting Room</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Host must admit participants manually
              </p>
            </div>
          </div>
          <button
            onClick={() => toggleSetting('waitingRoom')}
            disabled={savingKey === 'waitingRoom'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.waitingRoom ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.waitingRoom ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Passcode Setting */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
          <div className="flex items-center gap-2">
            <Key className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-semibold">Meeting Passcode</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="e.g. 123456 (Leave blank for none)"
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={handleSavePasscode}
              disabled={savingPasscode || passcodeInput === (settings.passcode || '')}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1 transition-all"
            >
              {savingPasscode ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save
            </button>
          </div>
        </div>
      </div>

      {/* Entry Rules */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <VolumeX className="h-3.5 w-3.5 text-pink-500" /> Participant Entry Rules
        </h4>

        {/* Mute on Entry */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <VolumeX className="h-4 w-4 text-slate-400" />
            <div>
              <p className="text-sm font-semibold">Mute on Entry</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically mute microphones upon join
              </p>
            </div>
          </div>
          <button
            onClick={() => toggleSetting('muteOnEntry')}
            disabled={savingKey === 'muteOnEntry'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.muteOnEntry ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.muteOnEntry ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Video Off on Entry */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <VideoOff className="h-4 w-4 text-slate-400" />
            <div>
              <p className="text-sm font-semibold">Video Off on Entry</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Turn off camera automatically upon join
              </p>
            </div>
          </div>
          <button
            onClick={() => toggleSetting('videoOffOnEntry')}
            disabled={savingKey === 'videoOffOnEntry'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.videoOffOnEntry ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.videoOffOnEntry ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Feature Permissions */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <Share2 className="h-3.5 w-3.5 text-emerald-500" /> Participant Permissions
        </h4>

        {/* Allow Screen Share */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <Share2 className="h-4 w-4 text-emerald-500" />
            <span className="text-sm font-semibold">Allow Screen Sharing</span>
          </div>
          <button
            onClick={() => toggleSetting('allowScreenShare')}
            disabled={savingKey === 'allowScreenShare'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.allowScreenShare ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.allowScreenShare ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Allow Whiteboard */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <PenTool className="h-4 w-4 text-pink-500" />
            <span className="text-sm font-semibold">Allow Whiteboard</span>
          </div>
          <button
            onClick={() => toggleSetting('allowWhiteboard')}
            disabled={savingKey === 'allowWhiteboard'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.allowWhiteboard ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.allowWhiteboard ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Allow Chat */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <MessageSquare className="h-4 w-4 text-blue-500" />
            <span className="text-sm font-semibold">Allow Chat</span>
          </div>
          <button
            onClick={() => toggleSetting('allowChat')}
            disabled={savingKey === 'allowChat'}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.allowChat ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.allowChat ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}