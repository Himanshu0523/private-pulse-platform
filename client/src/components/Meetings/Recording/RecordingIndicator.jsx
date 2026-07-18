export default function RecordingIndicator({ isRecording, duration = "00:00" }) {
  if (!isRecording) return null;

  return (
    <div className="flex animate-fadeIn items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 backdrop-blur-md">
      {/* Native-looking pulsing recording dot */}
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
      </span>
      
      {/* Monospaced duration to prevent text jumping as seconds tick */}
      <span className="font-mono text-xs font-semibold tracking-wide text-red-500">
        REC {duration}
      </span>
    </div>
  );
}