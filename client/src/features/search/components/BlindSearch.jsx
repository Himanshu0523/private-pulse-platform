import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, Shield, Loader2, X, Clock, FileText, Lock, ChevronRight } from 'lucide-react';
import { useWorkspaceSearch } from '../hooks/useWorkspaceSearch';
import { decryptFromSender } from '@/utils/crypto';

/**
 * BlindSearch — Zero-Knowledge Workspace Search Panel
 *
 * UI for the blind index search subsystem. The search term is hashed
 * client-side before being sent to the server. Results are encrypted
 * ciphertext blobs that are decrypted locally in the browser.
 *
 * Props:
 *   workspaceId {string} - Current workspace ID
 *   userPrivateKey {CryptoKey|null} - User's ECDH private key for decryption
 */
export const BlindSearch = ({ workspaceId, userPrivateKey }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [decryptedResults, setDecryptedResults] = useState([]);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  const { search, results, loading, error, clearResults } = useWorkspaceSearch(workspaceId);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Keyboard shortcut: Ctrl/Cmd+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Debounced search (500ms after typing stops)
  const handleQueryChange = useCallback((e) => {
    const val = e.target.value;
    setQuery(val);
    setDecryptedResults([]);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (val.trim().length < 2) {
      clearResults();
      return;
    }

    debounceRef.current = setTimeout(() => {
      search(val.trim());
    }, 500);
  }, [search, clearResults]);

  // Decrypt results as they arrive
  useEffect(() => {
    if (!results || results.length === 0) {
      setDecryptedResults([]);
      return;
    }

    let cancelled = false;

    (async () => {
      const decrypted = await Promise.all(
        results.map(async (msg) => {
          // Skip decryption if no private key or message is not E2EE
          if (!userPrivateKey || !msg.isEncrypted || !msg.ciphertext) {
            return { ...msg, plaintext: msg.text || '🔒 Encrypted message' };
          }
          try {
            const plaintext = await decryptFromSender(msg, userPrivateKey);
            return { ...msg, plaintext };
          } catch {
            return { ...msg, plaintext: '🔒 Unable to decrypt' };
          }
        })
      );

      if (!cancelled) setDecryptedResults(decrypted);
    })();

    return () => { cancelled = true; };
  }, [results, userPrivateKey]);

  const handleClose = () => {
    setIsOpen(false);
    setQuery('');
    setDecryptedResults([]);
    clearResults();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - d) / 86400000);
    if (diffDays === 0) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return d.toLocaleDateString([], { weekday: 'short' });
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const highlightText = (text, query) => {
    if (!text || !query) return text;
    const terms = query.split(/\s+/).filter(t => t.length > 1);
    if (terms.length === 0) return text;
    const pattern = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const parts = text.split(new RegExp(`(${pattern})`, 'gi'));
    return parts.map((part, i) =>
      new RegExp(pattern, 'i').test(part)
        ? <mark key={i} style={{ background: 'rgba(99,102,241,0.3)', color: 'inherit', borderRadius: '2px', padding: '0 1px' }}>{part}</mark>
        : part
    );
  };

  const modalContent = isOpen ? (
    <div className="fixed inset-0 z-[9999] flex items-start justify-center p-4 pt-[10vh]">
      {/* Backdrop */}
      <div
        className="fixed inset-0"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className="relative z-10 w-full max-w-2xl flex flex-col overflow-hidden"
        style={{
          background: 'var(--color-surface, #1a1a2e)',
          border: '1px solid rgba(99,102,241,0.3)',
          borderRadius: '16px',
          boxShadow: '0 25px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(99,102,241,0.1)',
          animation: 'slideDown 150ms ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Workspace Search"
      >
        {/* Header */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Shield size={16} style={{ color: '#818cf8', flexShrink: 0 }} />
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#818cf8', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Zero-Knowledge Workspace Search
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'monospace' }}>
              Ctrl+K
            </span>
            <button
              onClick={handleClose}
              style={{ padding: '4px', borderRadius: '6px', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', background: 'transparent', border: 'none' }}
              onMouseEnter={e => { e.target.style.background = 'rgba(255,255,255,0.08)'; e.target.style.color = '#fff'; }}
              onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = 'rgba(255,255,255,0.4)'; }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Search input */}
        <div style={{ padding: '12px 16px', position: 'relative' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            {loading
              ? <Loader2 size={18} style={{ position: 'absolute', left: '12px', color: '#818cf8', animation: 'spin 1s linear infinite', flexShrink: 0 }} />
              : <Search size={18} style={{ position: 'absolute', left: '12px', color: 'rgba(255,255,255,0.3)', flexShrink: 0 }} />
            }
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleQueryChange}
              placeholder="Search messages… (hashed client-side)"
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '10px',
                padding: '10px 40px 10px 40px',
                fontSize: '14px',
                color: '#fff',
                outline: 'none',
                transition: 'border-color 0.15s',
              }}
              onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.5)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.1)'; }}
            />
            {query && (
              <button
                onClick={() => { setQuery(''); clearResults(); setDecryptedResults([]); }}
                style={{ position: 'absolute', right: '10px', color: 'rgba(255,255,255,0.3)', background: 'transparent', border: 'none', cursor: 'pointer', padding: '2px' }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Results area */}
        <div style={{ overflowY: 'auto', maxHeight: '420px' }}>
          {/* Error */}
          {error && (
            <div style={{ margin: '0 16px 12px', padding: '10px 12px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', fontSize: '13px', color: '#f87171' }}>
              {error}
            </div>
          )}

          {/* Results list */}
          {decryptedResults.length > 0 && (
            <>
              <div style={{ padding: '0 16px 6px', fontSize: '11px', color: 'rgba(255,255,255,0.3)', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                {decryptedResults.length} result{decryptedResults.length !== 1 ? 's' : ''}
              </div>
              <div style={{ paddingBottom: '8px' }}>
                {decryptedResults.map((msg) => (
                  <div
                    key={msg._id}
                    style={{
                      margin: '0 8px 2px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'background 0.1s',
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'flex-start',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {msg.isEncrypted
                        ? <Lock size={14} style={{ color: '#818cf8' }} />
                        : <FileText size={14} style={{ color: '#818cf8' }} />
                      }
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13px', color: '#e2e8f0', lineHeight: 1.5, wordBreak: 'break-word' }}>
                        {highlightText(msg.plaintext, query)}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                        <Clock size={10} style={{ color: 'rgba(255,255,255,0.25)' }} />
                        <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)' }}>
                          {formatDate(msg.createdAt)}
                        </span>
                        {msg.isEncrypted && (
                          <span style={{ fontSize: '10px', color: '#818cf8', background: 'rgba(99,102,241,0.1)', padding: '1px 5px', borderRadius: '4px', fontWeight: 500 }}>
                            E2EE
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight size={14} style={{ color: 'rgba(255,255,255,0.2)', flexShrink: 0, marginTop: '2px' }} />
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Empty state */}
          {!loading && !error && query.length >= 2 && decryptedResults.length === 0 && results.length === 0 && (
            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
              <Search size={32} style={{ color: 'rgba(99,102,241,0.2)', margin: '0 auto 12px' }} />
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.4)', marginBottom: '4px' }}>No messages found</p>
              <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.2)' }}>Try a different keyword</p>
            </div>
          )}

          {/* Idle state */}
          {!query && (
            <div style={{ padding: '24px 20px', textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '8px' }}>
                <Shield size={16} style={{ color: '#818cf8' }} />
                <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>Cryptographically Private Search</span>
              </div>
              <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.25)', maxWidth: '360px', margin: '0 auto', lineHeight: 1.6 }}>
                Your search term is hashed with HMAC-SHA-256 locally before being sent.
                The server matches blind tokens — it never sees your query.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e' }} />
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.2)' }}>
            Blind index search active — zero plaintext transmitted
          </span>
        </div>
      </div>

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-12px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0)      scale(1);    }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  ) : null;

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all border shrink-0 text-xs sm:text-sm font-medium"
        style={{
          background: 'rgba(99,102,241,0.08)',
          border: '1px solid rgba(99,102,241,0.2)',
          color: '#818cf8',
        }}
        title="Workspace Search (Ctrl+K)"
        aria-label="Open workspace search"
      >
        <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="hidden sm:inline">Search</span>
        <span className="hidden md:inline ml-1 text-xs opacity-50">(Ctrl+K)</span>
      </button>

      {isOpen && createPortal(modalContent, document.body)}
    </>
  );
};

export default BlindSearch;
