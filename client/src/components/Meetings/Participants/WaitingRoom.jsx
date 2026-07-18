export default function WaitingRoom({ onLeave }) {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-white p-8">
      <h2 className="text-2xl font-bold mb-4">You're in the waiting room</h2>
      <p className="text-gray-400 mb-8">The host will let you in soon.</p>
      <button onClick={onLeave} className="px-6 py-2 bg-red-600 hover:bg-red-700 rounded-lg">
        Leave
      </button>
    </div>
  );
}