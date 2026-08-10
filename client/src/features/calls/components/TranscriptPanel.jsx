import { useRef, useEffect } from 'react';

export const TranscriptPanel = ({ transcripts = [], isRecording = false, error = null }) => {
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white p-4 rounded-xl border border-slate-800 shadow-md">
      <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
          <span>🎙️ Live Transcript</span>
          {isRecording && (
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
          )}
        </h3>
        <span className="text-[10px] text-slate-500 font-mono">Groq Whisper</span>
      </div>

      {error && (
        <div className="mb-2 p-2 rounded bg-red-900/40 border border-red-700/50 text-red-300 text-xs">
          ⚠️ {error}
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-slate-700">
        {transcripts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 text-xs italic py-8">
            <p>No speech detected yet...</p>
            <p className="text-[11px] text-slate-600 mt-1">Speak into your mic during a meeting.</p>
          </div>
        ) : (
          transcripts.map((t, idx) => (
            <div key={t._id || idx} className="text-sm bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-indigo-400 text-xs">{t.speakerName || 'Participant'}</span>
                <span className="text-[10px] text-slate-500">
                  {t.createdAt ? new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </span>
              </div>
              <p className="text-slate-200 text-xs leading-relaxed">{t.text}</p>
            </div>
          ))
        )}
        <div ref={scrollRef} />
      </div>
    </div>
  );
};