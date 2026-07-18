import { X, Video, ShieldAlert, CircleSlash } from 'lucide-react';

export default function RecordingModal({ 
  onClose, 
  onStart, 
  onStop, 
  isRecording 
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-surface2 px-4 py-3">
          <div className="flex items-center gap-2">
            <Video className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-text">Meeting Recording</h3>
          </div>
          <button 
            onClick={onClose} 
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {!isRecording ? (
            <>
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/10 p-3 text-sm text-primary">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <p>
                  <strong>Compliance Notice:</strong> By starting this recording, you confirm that you have informed all participants. An indicator will appear on everyone's screen.
                </p>
              </div>
              <p className="text-sm text-muted">
                The recording will capture the active speaker, screen shares, and meeting audio. It will be saved to your files automatically when the meeting ends.
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <span className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-40" />
                <span className="relative inline-flex h-4 w-4 rounded-full bg-red-500" />
              </span>
              <h3 className="mb-1 text-lg font-semibold text-text">Recording in Progress</h3>
              <p className="text-sm text-muted">You are currently recording this meeting.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border bg-surface2 px-4 py-3">
          <button 
            onClick={onClose}
            className="rounded-xl border border-border bg-transparent px-4 py-2 text-sm font-semibold text-text transition-colors hover:bg-surface"
          >
            {isRecording ? 'Close' : 'Cancel'}
          </button>
          
          {!isRecording ? (
            <button 
              onClick={() => {
                onStart();
                onClose();
              }}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-md shadow-primary/20 transition-all hover:scale-105 hover:bg-primaryHover"
            >
              Start Recording
            </button>
          ) : (
            <button 
              onClick={() => {
                onStop();
                onClose();
              }}
              className="flex items-center gap-2 rounded-xl bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-500 transition-colors hover:bg-red-500 hover:text-white"
            >
              <CircleSlash className="h-4 w-4" />
              Stop Recording
            </button>
          )}
        </div>

      </div>
    </div>
  );
}