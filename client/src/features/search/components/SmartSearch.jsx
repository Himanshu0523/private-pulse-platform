import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Sparkles, Loader2, X } from 'lucide-react';
import apiClient from "@/services/axios";

export const SmartSearch = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError('');
    setResult('');

    try {
      const response = await apiClient.post('/ai/search', { query });
      setResult(response.data.result);
    } catch (err) {
      console.error('Smart Search Error:', err);
      setError('Failed to perform smart search. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const modalContent = isOpen ? (
    <div className="fixed inset-0 z-[9999] flex items-start sm:items-center justify-center p-3 sm:p-4 pt-20 sm:pt-4 overflow-y-auto">
      {/* Backdrop overlay scrim */}
      <div 
        className="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />

      {/* Modal dialog */}
      <div 
        className="relative z-10 bg-surface border border-border rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 sm:px-5 sm:py-4 border-b border-border bg-surface2/50">
          <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2 text-text">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            AI Smart Search
          </h2>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1.5 hover:bg-surface2 rounded-xl transition-colors text-muted hover:text-text"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 flex-1 overflow-y-auto max-h-[70vh]">
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 w-5 h-5 text-muted pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask AI anything (e.g. 'What were the key decisions yesterday?')"
                className="w-full bg-background border border-border rounded-xl py-3 pl-11 pr-24 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-text text-sm sm:text-base placeholder:text-muted/70"
                autoFocus
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="absolute right-2 px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-xs sm:text-sm font-medium disabled:opacity-50 transition-colors flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
              </button>
            </div>
          </form>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm mb-4">
              {error}
            </div>
          )}

          {result && (
            <div className="bg-background rounded-xl border border-border p-4 sm:p-5 shadow-inner">
              <h3 className="text-xs font-semibold text-muted mb-2 uppercase tracking-wider">AI Analysis Result</h3>
              <div className="text-sm text-text leading-relaxed whitespace-pre-wrap">
                {result}
              </div>
            </div>
          )}

          {!loading && !result && !error && (
            <div className="text-center py-10 text-muted">
              <Sparkles className="w-10 h-10 mx-auto mb-3 text-indigo-400/40" />
              <p className="text-sm font-medium text-text/80 mb-1">Search conversations with AI</p>
              <p className="text-xs text-muted">Ask questions in natural language to search across messages and channel history.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 transition-all border border-indigo-500/20 shrink-0 text-xs sm:text-sm font-medium"
        title="AI Smart Search"
      >
        <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="hidden sm:inline">Smart Search</span>
      </button>

      {isOpen && createPortal(modalContent, document.body)}
    </>
  );
};
