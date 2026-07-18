import { useState } from 'react';
import { updateRoomSettings } from '@/features/rooms/api/rooms';
import { useSocket } from '@/hooks/useSocket';

export default function HostControls({ roomCode, initialSettings }) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const socket = useSocket();

  const toggle = async (key) => {
    const newValue = !settings[key];
    setSettings(prev => ({ ...prev, [key]: newValue }));
    setSaving(true);
    try {
      await updateRoomSettings(roomCode, { settings: { [key]: newValue } });
      // Broadcast to other participants
      socket.emit('host-controls-changed', roomCode, { [key]: newValue });
    } catch (err) {
      // Revert on failure
      setSettings(prev => ({ ...prev, [key]: !newValue }));
      console.error('Failed to update setting:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 rounded-lg border bg-white p-4 shadow-sm">
      <h3 className="text-lg font-semibold mb-3">Host Controls</h3>
      <div className="space-y-2">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={settings.allowScreenShare} onChange={() => toggle('allowScreenShare')} disabled={saving} />
          Allow Screen Sharing
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={settings.allowWhiteboard} onChange={() => toggle('allowWhiteboard')} disabled={saving} />
          Allow Whiteboard
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={settings.allowChat} onChange={() => toggle('allowChat')} disabled={saving} />
          Allow Chat
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={settings.locked} onChange={() => toggle('locked')} disabled={saving} />
          Lock Room (no new joins)
        </label>
      </div>
      {saving && <p className="text-sm text-blue-500 mt-2">Saving...</p>}
    </div>
  );
}