/**
 * BlindSearch.jsx — Zero-Knowledge Global Message Search
 *
 * Trigger: Ctrl+K (global keyboard shortcut)
 *
 * Flow:
 *   1. User types a search term.
 *   2. Client normalises + HMAC-hashes it using the workspace-specific salt
 *      (Web Crypto API — server never sees raw text or the salt).
 *   3. The 64-char hex blind token is sent to POST /api/workspaces/:id/search.
 *   4. Server returns matching *encrypted* message payloads.
 *   5. Client decrypts each result locally and renders the plaintext preview.
 *
 * Props:
 *   workspaceId    (string)     — Current workspace MongoDB ObjectId.
 *   userPrivateKey (CryptoKey)  — User's ECDH private key for decryption.
 *   onClose        (function)   — Called when the modal should be dismissed.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, Lock, Loader2, MessageSquare, AlertCircle, ShieldCheck } from 'lucide-react';
import apiClient from '@/services/axios';
import {
  hashSearchTerm,
  getOrCreateWorkspaceHmacKey,
} from '@/utils/crypto';
import { decryptFromSender } from '@/utils/crypto';
import { importPublicKey } from '@/utils/crypto/hkdf';

// ── In-memory cache for fetched sender public keys ────────────────────────
const senderKeyCache = new Map();

async function getSenderPublicKey(senderPublicKeyJwk) {
  if (!senderPublicKeyJwk) return null;
  const cacheKey = JSON.stringify(senderPublicKeyJwk);
  if (senderKeyCache.has(cacheKey)) return senderKeyCache.get(cacheKey);
  try {
    const key = await importPublicKey(senderPublicKeyJwk);
    senderKeyCache.set(cacheKey, key);
    return key;
  } catch {
    return null;
  }
}

/**
 * Attempts to decrypt a single message result payload.
 * Returns the plaintext string or null on failure.
 */
async function decryptResult(msg, userPrivateKey) {
  if (!msg.isEncrypted || !msg.ciphertext) return '[Unencrypted message]';
  if (!userPrivateKey) return '[Key not ready]';

  try {
    const senderPublicKey = await getSenderPublicKey(msg.senderPublicKeyJwk);
    return await decryptFromSender(msg, userPrivateKey, senderPublicKey);
  } catch {
    return null; // Message not decryptable (different key pair / corrupt)
  }
}

// ── Format relative timestamp ─────────────────────────────────────────────
function formatDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'short' });
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// ── Highlight a keyword inside text ──────────────────────────────────────
function highlightTerm(text, term) {
  if (!term || !text) return text;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    new RegExp(`^${escaped}$`, 'i').test(part)
      ? <mark key={i} className="bg-[#00a884]/30 text-[#00a884] rounded px-0.5">{part}</mark>
      : part
  );
}

export default function BlindSearch({ workspaceId, userPrivateKey, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [decryptedTexts, setDecryptedTexts] = useState({}); // _id → plaintext
  const [status, setStatus] = useState('idle'); // idle | hashing | loading | done | error | no-workspace
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef(null);
  // Ref-based debounce — avoids setState-in-effect lint error
  const debounceTimer = useRef(null);
  const lastSearchedTerm = useRef(''); // used for the empty-state label

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  // ── Core search logic (called by debounced handler) ───────────────────
  const performSearch = useCallback(async (term) => {
    const trimmed = term.trim();
    lastSearchedTerm.current = trimmed;

    if (!trimmed || trimmed.length < 2) {
      setResults([]);
      setDecryptedTexts({});
      setStatus('idle');
      return;
    }

    if (!workspaceId) {
      setStatus('no-workspace');
      return;
    }

    try {
      // 1. Hash the search term client-side
      setStatus('hashing');
      const hmacKey = await getOrCreateWorkspaceHmacKey(workspaceId);
      const blindHash = await hashSearchTerm(trimmed, hmacKey);

      if (!blindHash) {
        setResults([]);
        setStatus('done');
        return;
      }

      // 2. Send only the blind hash to the server
      setStatus('loading');
      const { data } = await apiClient.post(
        `/workspaces/${workspaceId}/search`,
        { blindSearchHash: blindHash, limit: 20 }
      );

      const hits = data.results || [];
      setResults(hits);
      setStatus('done');

      // 3. Decrypt each result locally (non-blocking, Promise.allSettled)
      const decryptJobs = hits.map(async (msg) => {
        const plain = await decryptResult(msg, userPrivateKey);
        return [msg._id, plain];
      });

      Promise.allSettled(decryptJobs).then((settled) => {
        const map = {};
        settled.forEach((r) => {
          if (r.status === 'fulfilled' && r.value) {
            const [id, text] = r.value;
            map[id] = text;
          }
        });
        setDecryptedTexts(map);
      });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Search failed';
      setErrorMsg(msg);
      setStatus('error');
    }
  }, [workspaceId, userPrivateKey]);

  // ── Debounced onChange — pure event-handler chain, no setState in effect ─
  const handleQueryChange = useCallback((e) => {
    const value = e.target.value;
    setQuery(value);
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      performSearch(value);
    }, 420);
  }, [performSearch]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => clearTimeout(debounceTimer.current);
  }, []);

  // ── Render helpers ─────────────────────────────────────────────────────
  const isSearching = status === 'hashing' || status === 'loading';

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[10vh]"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Modal */}
      <div
        className="w-full max-w-xl mx-4 bg-[#1f2c34] rounded-2xl shadow-2xl border border-[#2a3942] overflow-hidden flex flex-col"
        style={{ maxHeight: '70vh' }}
      >
        {/* Header bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#2a3942]">
          {/* Animated icon changes with state */}
          {isSearching ? (
            <Loader2 className="h-5 w-5 text-[#00a884] animate-spin shrink-0" />
          ) : (
            <Search className="h-5 w-5 text-[#8696a0] shrink-0" />
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleQueryChange}
            placeholder="Search encrypted messages…"
            className="flex-1 bg-transparent text-[#e9edef] placeholder-[#8696a0] outline-none text-base"
          />

          {query && (
            <button
              onClick={() => {
                clearTimeout(debounceTimer.current);
                setQuery('');
                setResults([]);
                setDecryptedTexts({});
                setStatus('idle');
              }}
              className="p-1 rounded-full hover:bg-[#2a3942] transition-colors"
            >
              <X className="h-4 w-4 text-[#8696a0]" />
            </button>
          )}

          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-[#2a3942] transition-colors ml-1"
            title="Close (Esc)"
          >
            <X className="h-5 w-5 text-[#8696a0]" />
          </button>
        </div>

        {/* Zero-knowledge badge */}
        <div className="flex items-center gap-2 px-4 py-2 bg-[#00a884]/10 border-b border-[#00a884]/20">
          <ShieldCheck className="h-3.5 w-3.5 text-[#00a884] shrink-0" />
          <span className="text-[11px] text-[#00a884] font-medium tracking-wide">
            Zero-knowledge search — raw text is never sent to the server
          </span>
        </div>

        {/* Results area */}
        <div className="flex-1 overflow-y-auto">

          {/* Idle / too short */}
          {status === 'idle' && (
            <div className="flex flex-col items-center justify-center py-16 text-[#8696a0] gap-3">
              <div className="p-4 rounded-full bg-[#2a3942]">
                <Lock className="h-6 w-6" />
              </div>
              <p className="text-sm font-light">Type at least 2 characters to search</p>
            </div>
          )}

          {/* Hashing / loading shimmer */}
          {isSearching && (
            <div className="p-4 space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse flex gap-3 items-start px-2 py-3">
                  <div className="h-8 w-8 rounded-full bg-[#2a3942] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-[#2a3942] rounded w-1/3" />
                    <div className="h-3 bg-[#2a3942] rounded w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* No workspace */}
          {status === 'no-workspace' && (
            <div className="flex flex-col items-center justify-center py-16 text-[#8696a0] gap-3 text-center px-8">
              <AlertCircle className="h-8 w-8 text-amber-500" />
              <p className="text-sm">Global search requires an active workspace context.</p>
            </div>
          )}

          {/* Error */}
          {status === 'error' && (
            <div className="flex flex-col items-center justify-center py-16 text-[#8696a0] gap-3 text-center px-8">
              <AlertCircle className="h-8 w-8 text-red-400" />
              <p className="text-sm text-red-400">{errorMsg}</p>
            </div>
          )}

          {/* Done — empty */}
          {status === 'done' && results.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-[#8696a0] gap-3">
              <MessageSquare className="h-8 w-8" />
              <p className="text-sm font-light">No messages matched &ldquo;{lastSearchedTerm.current}&rdquo;</p>
            </div>
          )}

          {/* Done — results */}
          {status === 'done' && results.length > 0 && (
            <div>
              {/* Result count */}
              <div className="px-4 py-2 text-[11px] font-semibold text-[#8696a0] uppercase tracking-wider border-b border-[#2a3942]">
                {results.length} encrypted match{results.length !== 1 ? 'es' : ''} found
              </div>

              {results.map((msg) => {
                const plaintext = decryptedTexts[msg._id];
                const isDecrypting = plaintext === undefined;
                const cannotDecrypt = plaintext === null;
                const displayText = cannotDecrypt
                  ? '🔒 Cannot decrypt (different key pair)'
                  : isDecrypting
                  ? '…'
                  : plaintext;

                return (
                  <div
                    key={msg._id}
                    className="flex items-start gap-3 px-4 py-3.5 hover:bg-[#2a3942]/50 transition-colors border-b border-[#1f2c34] cursor-default"
                  >
                    {/* Sender avatar placeholder */}
                    <div className="h-9 w-9 rounded-full bg-[#2a3942] flex items-center justify-center shrink-0 mt-0.5">
                      <MessageSquare className="h-4 w-4 text-[#8696a0]" />
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Meta row */}
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[12px] font-semibold text-[#00a884]">
                          {msg.sender?.displayName || msg.sender?.email || 'Unknown'}
                        </span>
                        <span className="text-[11px] text-[#8696a0]">
                          {formatDate(msg.createdAt)}
                        </span>
                        {msg.isEncrypted && (
                          <span className="flex items-center gap-1 text-[10px] text-[#8696a0] ml-auto shrink-0">
                            <Lock className="h-2.5 w-2.5" />
                            E2E
                          </span>
                        )}
                      </div>

                      {/* Message text */}
                      <p className={`text-sm leading-relaxed truncate ${
                        cannotDecrypt
                          ? 'text-[#8696a0] italic'
                          : isDecrypting
                          ? 'text-[#8696a0] animate-pulse'
                          : 'text-[#e9edef]'
                      }`}>
                        {isDecrypting
                          ? 'Decrypting…'
                          : highlightTerm(displayText, debouncedQuery)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#2a3942] flex items-center justify-between text-[11px] text-[#8696a0]">
          <span>
            <kbd className="px-1.5 py-0.5 bg-[#2a3942] rounded text-[10px] font-mono mr-1">Esc</kbd>
            to close
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-[#00a884]" />
            Blind Index Search
          </span>
        </div>
      </div>
    </div>
  );
}
