import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import { useEncryption } from "@/hooks/useEncryption";

const EncryptionContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export function EncryptionProvider({ children }) {
  const [password, setPasswordState] = useState(() => {
    return sessionStorage.getItem("pulse_session_pass") || null;
  });
  const encryption = useEncryption();

  // Destructure stable references to avoid depending on the whole object
  const { ready, initialize } = encryption;

  // Auto-initialize when password is set — depend on stable primitives/callbacks only
  useEffect(() => {
    if (password && !ready) {
      initialize(password);
    }
  }, [password, ready, initialize]);

  const unlock = useCallback((pass) => {
    sessionStorage.setItem("pulse_session_pass", pass);
    setPasswordState(pass);
  }, []);

  const lock = useCallback(() => {
    sessionStorage.removeItem("pulse_session_pass");
    setPasswordState(null);
  }, []);

  // Memoize context value so consumers only re-render when something actually changes
  const value = useMemo(
    () => ({
      ready: encryption.ready,
      error: encryption.error,
      initialize: encryption.initialize,
      encryptFor: encryption.encryptFor,
      decrypt: encryption.decrypt,
      unlock,
      lock,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      encryption.ready,
      encryption.error,
      encryption.initialize,
      encryption.encryptFor,
      encryption.decrypt,
      unlock,
      lock,
    ]
  );

  return (
    <EncryptionContext.Provider value={value}>
      {children}
    </EncryptionContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useEncryptionContext = () => useContext(EncryptionContext);
