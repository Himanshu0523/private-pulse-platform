import { useState, useEffect } from 'react';
import { X, Sparkles, Loader2 } from 'lucide-react';
import apiClient from '@/services/axios';

export default function ChatSummaryModal({ conversationId, onClose }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await apiClient.post(`/ai/summarize/${conversationId}`);
        setSummary(response.data);
      } catch (err) {
        setError('Failed to generate summary or AI service unavailable.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, [conversationId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-surface border border-border rounded-xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface-hover/30">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            AI Conversation Summary
          </h2>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-surface-hover rounded-lg transition-colors text-muted hover:text-text"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex-1 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-4">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-sm text-muted animate-pulse">Reading recent messages and generating summary...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm text-center">
              {error}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-sm text-text leading-relaxed whitespace-pre-wrap">
                {summary?.summaryText || 'No summary available.'}
              </div>
              <p className="text-[10px] text-muted text-right mt-4 pt-2 border-t border-border">
                Summarized {summary?.messageCountAtSummary} messages.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
