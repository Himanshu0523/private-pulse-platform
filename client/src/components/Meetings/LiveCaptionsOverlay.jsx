// client/src/components/Meeting/LiveCaptionsOverlay.jsx

export default function LiveCaptionsOverlay({ captions, visible }) {
  if (!visible || !captions || !captions.text) return null;
  return (
    <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-6 py-3 rounded-full text-center max-w-2xl">
      <span className="text-sm">{captions.text}</span>
      {captions.speaker && (
        <span className="text-xs text-gray-400 ml-2">— {captions.speaker}</span>
      )}
    </div>
  );
}