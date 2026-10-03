import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Sparkles, Loader2, X } from 'lucide-react';
import apiClient from "@/services/axios";
import { useChatStore } from "@/features/chat/store/chatStore";
import { getFriends } from "@/features/friends/api/friends";

export const SmartSearch = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Filter States
  const [scope, setScope] = useState('all'); // 'all' | 'current'
  const [dateRange, setDateRange] = useState('all'); // 'all' | 'today' | '7days' | '30days'
  const [friends, setFriends] = useState([]);
  const [selectedFriendId, setSelectedFriendId] = useState('');

  const activeConversationId = useChatStore((state) => state.activeConversationId);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      getFriends()
        .then((data) => setFriends(data || []))
        .catch((err) => console.error("Error loading friends for search:", err));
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
      const payload = {
        query,
        dateRange,
        conversationId: scope === 'current' ? activeConversationId : null,
        friendId: selectedFriendId || null
      };

      const response = await apiClient.post('/ai/search', payload);
      setResult(response.data.result);
    } catch (err) {
      console.error('Smart Search Error:', err);
      setError('Failed to perform smart search. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const answerText = typeof result === 'object' ? result.answer : (typeof result === 'string' ? result : '');
  const matches = typeof result === 'object' && Array.isArray(result.matches) ? result.matches : [];
  const intent = typeof result === 'object' ? result.intent : 'GENERAL_QUERY';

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
        className="relative z-10 bg-surface/95 dark:bg-surface/95 border border-border/80 rounded-2xl shadow-2xl backdrop-blur-xl w-full max-w-2xl flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 sm:px-5 sm:py-4 border-b border-border/80 bg-surface2/50">
          <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2.5 text-text">
            <div className="p-1.5 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <span>AI Smart Search Engine</span>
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
          <form onSubmit={handleSearch} className="mb-4 space-y-3">
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 w-5 h-5 text-muted pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type sentence or question (e.g. 'What decisions were made today?')"
                className="w-full bg-background border border-border rounded-xl py-3 pl-11 pr-24 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all text-text text-sm sm:text-base placeholder:text-muted/70"
                autoFocus
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="absolute right-2 px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-xs sm:text-sm font-medium disabled:opacity-50 transition-colors flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Execute'}
              </button>
            </div>

            {/* Scope, Friend Contact & Date Range Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {/* Scope & Contact filter */}
              <div className="flex flex-wrap items-center gap-1.5 bg-surface2/60 p-1 rounded-xl border border-border/60 text-xs">
                <button
                  type="button"
                  onClick={() => { setScope('all'); setSelectedFriendId(''); }}
                  className={`px-2.5 py-1 rounded-lg transition-all font-medium flex items-center gap-1 ${
                    scope === 'all' && !selectedFriendId ? 'bg-indigo-500 text-white shadow-xs' : 'text-muted hover:text-text'
                  }`}
                >
                  🌐 All Chats
                </button>
                <button
                  type="button"
                  onClick={() => { setScope('current'); setSelectedFriendId(''); }}
                  disabled={!activeConversationId}
                  className={`px-2.5 py-1 rounded-lg transition-all font-medium flex items-center gap-1 disabled:opacity-40 ${
                    scope === 'current' ? 'bg-indigo-500 text-white shadow-xs' : 'text-muted hover:text-text'
                  }`}
                  title={!activeConversationId ? "Open a chat to search inside current chat" : "Search in current conversation"}
                >
                  💬 Current Chat
                </button>

                {/* Friend Contacts Selector Dropdown */}
                {friends.length > 0 && (
                  <select
                    value={selectedFriendId}
                    onChange={(e) => {
                      setSelectedFriendId(e.target.value);
                      if (e.target.value) setScope('all');
                    }}
                    className={`bg-background/80 border border-border/80 text-[11px] font-medium rounded-lg px-2 py-1 text-text focus:outline-none focus:border-indigo-500 transition-all ${
                      selectedFriendId ? 'border-indigo-500/50 text-indigo-400 font-semibold' : ''
                    }`}
                  >
                    <option value="">👤 Filter by Friend...</option>
                    {friends.map((f) => {
                      const friendObj = f.recipient || f.requester || f;
                      const name = friendObj.displayName || friendObj.username || "Friend";
                      return (
                        <option key={friendObj._id} value={friendObj._id}>
                          👤 {name}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              {/* Date range filter */}
              <div className="flex items-center gap-1 bg-surface2/60 p-1 rounded-xl border border-border/60 text-xs">
                {[
                  { id: 'all', label: 'All Time' },
                  { id: 'today', label: 'Today' },
                  { id: '7days', label: '7 Days' },
                  { id: '30days', label: '30 Days' },
                ].map((range) => (
                  <button
                    key={range.id}
                    type="button"
                    onClick={() => setDateRange(range.id)}
                    className={`px-2 py-1 rounded-lg transition-all font-medium text-[11px] ${
                      dateRange === range.id ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'text-muted hover:text-text'
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm mb-4">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-4">
              {/* Intent badge */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider">AI Executive Answer</span>
                {intent && (
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-bold tracking-wider uppercase">
                    {intent.replace('_', ' ')}
                  </span>
                )}
              </div>

              {/* Synthesized Answer */}
              <div className="bg-background rounded-xl border border-border p-4 sm:p-5 shadow-inner">
                <div className="text-sm text-text leading-relaxed whitespace-pre-wrap">
                  {answerText}
                </div>
              </div>

              {/* Matched source messages evidence */}
              {matches.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-muted mb-2 uppercase tracking-wider">Matched Chat Evidence ({matches.length})</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {matches.map((msg, idx) => (
                      <div key={msg.id || idx} className="p-3 rounded-xl bg-surface2/60 border border-border/80 text-xs">
                        <div className="flex items-center justify-between text-muted mb-1 font-medium">
                          <span className="text-indigo-400 font-semibold">{msg.sender}</span>
                          <span className="text-[11px] opacity-75">{msg.conversationName} • {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-text/90 italic">"{msg.content}"</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!loading && !result && !error && (
            <div className="text-center py-10 text-muted">
              <Sparkles className="w-10 h-10 mx-auto mb-3 text-indigo-400/40" />
              <p className="text-sm font-medium text-text/80 mb-1">Execute AI Sentence Queries</p>
              <p className="text-xs text-muted">Filter by current active chat or date range to run targeted AI searches.</p>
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
        className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-[var(--pulse-primary-soft)] text-[var(--pulse-primary-hover)] hover:bg-[var(--pulse-primary)]/20 transition-all border border-[var(--pulse-primary)]/20 shrink-0 text-xs sm:text-sm font-medium"
        title="AI Smart Search"
      >
        <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="hidden sm:inline">Smart Search</span>
      </button>

      {isOpen && createPortal(modalContent, document.body)}
    </>
  );
};
