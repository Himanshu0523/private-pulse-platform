import { useEffect } from 'react';
import { useEncryptionContext } from '@/context/EncryptionContext';

/**
 * Call this hook once after the user logs in successfully.
 * @param {string} password - the user's password (used to derive the wrapping key)
 */
export function useSetupEncryption(password) {
  const { ready, error, initialize } = useEncryptionContext();

  useEffect(() => {
    if (password) {
      initialize(password);
    }
  }, [password, initialize]);

  return { encryptionReady: ready, encryptionError: error };
}