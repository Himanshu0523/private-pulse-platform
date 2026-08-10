/**
 * @deprecated  DO NOT USE — this file is superseded by useCallSocket.js.
 *
 * This listener was a duplicate of useCallSocket and caused:
 * 1. Double socket event registrations (call:incoming fired twice)
 * 2. Conflicting data shapes written to callStore.incomingCall
 *
 * All call socket event handling is now centralized in:
 *   src/features/calls/hooks/useCallSocket.js
 *
 * This file is kept only to prevent import errors in case of stale references.
 */
export const useCallListener = () => {
  // no-op — see useCallSocket.js
}