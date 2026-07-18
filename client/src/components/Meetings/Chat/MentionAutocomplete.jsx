export default function MentionAutocomplete({ participants, onSelect, position }) {
  if (!participants || participants.length === 0) return null;
  return (
    <div className="absolute bg-white border rounded shadow-lg z-50" style={{ bottom: position }}>
      {participants.map(p => (
        <div
          key={p.user._id}
          onClick={() => onSelect(p.user)}
          className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
        >
          {p.user.displayName}
        </div>
      ))}
    </div>
  );
}