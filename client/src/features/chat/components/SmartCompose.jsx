import { useState, useRef, useEffect } from 'react';
import { Sparkles, Loader2, X, ChevronRight } from 'lucide-react';
import apiClient from '@/services/axios';

const TONE_COLORS = {
  Formal: 'text-blue-400 bg-blue-500/10 border-blue-500/25',
  Casual: 'text-purple-400 bg-purple-500/10 border-purple-500/25',
  Friendly: 'text-green-400 bg-green-500/10 border-green-500/25',
  Aggressive: 'text-red-400 bg-red-500/10 border-red-500/25',
  Neutral: 'text-gray-400 bg-gray-500/10 border-gray-500/25',
  Uncertain: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/25',
};

const REWRITE_LABELS = {
  formal: { emoji: '🎩', label: 'Formal', color: 'hover:border-blue-500/50 hover:bg-blue-500/5' },
  casual: { emoji: '😎', label: 'Casual', color: 'hover:border-purple-500/50 hover:bg-purple-500/5' },
  friendly: { emoji: '😊', label: 'Friendly', color: 'hover:border-green-500/50 hover:bg-green-500/5' },
  concise: { emoji: '⚡', label: 'Concise', color: 'hover:border-indigo-500/50 hover:bg-indigo-500/5' },
};

/**
 * SmartCompose — AI Tone Analyzer + Message Rewriter
 * Shows a floating popover above the message input with tone analysis
 * and four one-click rewrite options (Formal, Casual, Friendly, Concise).
 */
export default function SmartCompose({ message, onInsert }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const popoverRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Reset result when message changes significantly
  useEffect(() => {
    setResult(null);
    setError('');
  }, [message]);

  const handleAnalyze = async () => {
    if (!message?.trim() || message.trim().length < 3) return;
    setOpen(true);
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const { data } = await apiClient.post('/ai/compose', { message });
      setResult(data);
    } catch (err) {
      setError('Could not analyze message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInsert = (text) => {
    onInsert(text);
    setOpen(false);
    setResult(null);
  };

  const canAnalyze = message?.trim().length >= 3;
  const toneColorClass = result ? (TONE_COLORS[result.detectedTone] || TONE_COLORS.Neutral) : '';

  return (
    <div className="relative" ref={popoverRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={handleAnalyze}
        disabled={!canAnalyze}
        title={canAnalyze ? 'AI Tone Analyzer & Smart Rewrite' : 'Type a message to analyze'}
        className={`p-2 rounded-lg transition-all duration-200 flex items-center gap-1 ${
          canAnalyze
            ? 'text-indigo-400 hover:bg-indigo-500/15 hover:text-indigo-300 border border-indigo-500/20 hover:border-indigo-500/40'
            : 'text-muted/40 cursor-not-allowed'
        }`}
      >
        <Sparkles className="w-4 h-4" />
      </button>

      {/* Popover */}
      {open && (
        <div className="absolute bottom-full mb-2 right-0 w-[340px] sm:w-[400px] bg-surface border border-border rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface2/60">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span className="text-sm font-semibold text-text">AI Smart Compose</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-surface text-muted hover:text-text transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            {/* Loading */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-6 gap-3">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                <p className="text-xs text-muted">Analyzing your message...</p>
              </div>
            )}

            {/* Error */}
            {error && !loading && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                {error}
              </div>
            )}

            {/* Results */}
            {result && !loading && (
              <>
                {/* Original message preview */}
                <div className="text-xs text-muted italic border-l-2 border-border pl-3 py-1 truncate" title={message}>
                  "{message}"
                </div>

                {/* Tone Analysis */}
                <div className="flex items-start gap-2 bg-surface2/50 rounded-xl p-3 border border-border/60">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Tone Detected</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${toneColorClass}`}>
                        {result.detectedTone}
                      </span>
                    </div>
                    <p className="text-xs text-text/80 leading-relaxed">{result.toneAnalysis}</p>
                  </div>
                </div>

                {/* Rewrite Options */}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-2">Rewrite As</p>
                  <div className="space-y-1.5">
                    {Object.entries(result.rewrites).map(([key, text]) => {
                      const meta = REWRITE_LABELS[key];
                      if (!meta) return null;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleInsert(text)}
                          className={`w-full text-left p-3 rounded-xl border border-border/60 transition-all duration-150 group ${meta.color}`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold text-text flex items-center gap-1.5">
                              <span>{meta.emoji}</span>
                              {meta.label}
                            </span>
                            <ChevronRight className="w-3 h-3 text-muted group-hover:text-text transition-colors" />
                          </div>
                          <p className="text-xs text-text/70 leading-relaxed line-clamp-2">{text}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
