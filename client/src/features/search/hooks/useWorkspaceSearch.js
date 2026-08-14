import { useState, useCallback, useRef } from 'react';
import apiClient from '@/services/axios';
import { hashSearchTerm, getOrCreateWorkspaceHmacKey } from '@/utils/crypto';

/**
 * useWorkspaceSearch — Blind Index Search Hook
 *
 * Executes the full client-side blind search pipeline:
 *  1. Normalize + hash the search term using the workspace HMAC key
 *  2. POST the blind hash to /api/workspaces/:id/search
 *  3. Return the encrypted result payloads for the UI to decrypt
 *
 * The server never sees the plaintext search query.
 *
 * @param {string} workspaceId - The workspace to search within
 * @returns {{ search, results, loading, error, clearResults }}
 */
export function useWorkspaceSearch(workspaceId) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const search = useCallback(async (rawSearchTerm) => {
    const term = rawSearchTerm?.trim();
    if (!term || !workspaceId) return;

    // Cancel any in-flight request
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setResults([]);

    try {
      // Step 1: Get the workspace HMAC key and hash the search term
      const hmacKey = await getOrCreateWorkspaceHmacKey(workspaceId);
      const blindSearchHash = await hashSearchTerm(term, hmacKey);

      if (!blindSearchHash) {
        // Term was a stop-word or too short after normalization
        setError('Search term is too generic. Try a more specific keyword.');
        setLoading(false);
        return;
      }

      // Step 2: POST only the blind hash — server never receives the raw term
      const { data } = await apiClient.post(
        `/workspaces/${workspaceId}/search`,
        {
          blindSearchHash,
          searchScope: 'CURRENT_WORKSPACE',
          limit: 20,
        },
        { signal: controller.signal }
      );

      // Step 3: Return encrypted payloads — decryption happens in the UI layer
      setResults(data.results || []);
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') return;
      console.error('[useWorkspaceSearch] Search failed:', err);
      setError(err.response?.data?.message || 'Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  const clearResults = useCallback(() => {
    setResults([]);
    setError(null);
  }, []);

  return { search, results, loading, error, clearResults };
}
