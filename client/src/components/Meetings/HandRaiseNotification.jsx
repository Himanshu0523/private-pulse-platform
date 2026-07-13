export default function HandRaiseNotification({ userName, onLowerHand, isHost }) {
  return (
    <div className="fixed top-16 left-1/2 transform -translate-x-1/2 bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-2 rounded-lg shadow-lg z-50 flex items-center gap-3">
      <span className="font-medium">{userName} raised a hand</span>
      {isHost ? (
        <button onClick={onLowerHand} className="text-sm bg-yellow-200 hover:bg-yellow-300 px-2 py-1 rounded">
          Lower hand
        </button>
      ) : (
        <span className="text-sm text-gray-500">Waiting for host</span>
      )}
    </div>
  );
}