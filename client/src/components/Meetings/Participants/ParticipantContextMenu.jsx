export default function ParticipantContextMenu({ x, y, participant, isHost, onAction, onClose }) {
  const menuItems = [
    { label: 'Mute', action: 'mute' },
    { label: 'Disable video', action: 'disableVideo' },
    { label: 'Rename (local)', action: 'rename' },
  ];
  if (isHost) {
    menuItems.push(
      { label: 'Remove', action: 'remove' },
      { label: 'Make co‑host', action: 'makeCoHost' },
      { label: 'Spotlight for everyone', action: 'spotlight' }
    );
  }
  menuItems.push({ label: 'Private chat', action: 'privateChat' });
  menuItems.push({ label: 'Pin video', action: 'pin' });

  return (
    <div className="absolute bg-white rounded-lg shadow-xl py-1 z-50" style={{ left: x, top: y }}>
      {menuItems.map(item => (
        <button
          key={item.action}
          onClick={() => { onAction(item.action); onClose(); }}
          className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
