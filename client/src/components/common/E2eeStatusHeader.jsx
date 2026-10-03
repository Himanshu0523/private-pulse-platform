import { useState } from 'react';
import { useEncryptionContext } from '@/context/EncryptionContext';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import E2eeUnlockModal from './E2eeUnlockModal';

export default function E2eeStatusHeader() {
  const { ready } = useEncryptionContext();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => {
          if (!ready) setModalOpen(true);
        }}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
          ready
            ? 'bg-[var(--pulse-surface-hover)] text-[var(--pulse-text-secondary)] border-[var(--pulse-border-subtle)] hover:border-[var(--pulse-primary)]/30'
            : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/30 hover:bg-amber-100 dark:hover:bg-amber-950/40 animate-pulse'
        }`}
        title={ready ? 'Private & encrypted. Only you and the people in this chat can read your messages. Not even Pulse.' : 'Encryption not active — click to enable'}
      >
        {ready ? (
          <>
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Private & encrypted</span>
          </>
        ) : (
          <>
            <ShieldAlert className="h-4 w-4" />
            <span className="hidden sm:inline">Enable encryption</span>
          </>
        )}
      </button>

      <E2eeUnlockModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
