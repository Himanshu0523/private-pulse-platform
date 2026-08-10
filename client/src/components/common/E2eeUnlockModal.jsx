import { useState } from 'react';
import { useEncryptionContext } from '@/context/EncryptionContext';
import { Lock, Unlock, Loader2, X } from 'lucide-react';

export default function E2eeUnlockModal({ isOpen, onClose }) {
  const { initialize, ready, error, unlock } = useEncryptionContext();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password.trim()) return;

    setLoading(true);
    setLocalError('');

    try {
      // derive wrapping key and load private key
      await initialize(password);
      // save to session storage and update context state
      unlock(password);
      onClose();
    } catch (err) {
      console.error(err);
      setLocalError('Invalid password. Failed to decrypt your identity key.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden p-6 relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-muted hover:text-text transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center mt-2">
          <div className="p-3 bg-primary/10 text-primary rounded-full mb-4">
            <Lock className="h-8 w-8 animate-pulse" />
          </div>
          <h3 className="text-xl font-bold text-text">Unlock Secure Chats</h3>
          <p className="text-sm text-muted mt-1.5 px-4">
            Enter your account password to decrypt and load your End-to-End Encryption keys in this session.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-2">
              Password
            </label>
            <input
              type="password"
              required
              placeholder="Enter your account password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-surface/50 text-text placeholder-muted transition-all"
            />
          </div>

          {(localError || error) && (
            <p className="text-xs font-medium text-red-500 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-lg">
              ⚠️ {localError || error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primaryHover text-white rounded-xl py-3 font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Deriving wrapping keys...
              </>
            ) : (
              <>
                <Unlock className="h-4 w-4" /> Unlock Chats
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
