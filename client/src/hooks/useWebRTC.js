/**
 * useWebRTC.js  — NOW A WRAPPER AROUND THE MEDIASOUP SFU HOOK
 *
 * ActiveRoom.jsx imports this hook for its public API:
 *   { localStream, remoteStreams, screenStream,
 *     startMedia, hangUp, toggleMute, toggleVideo,
 *     isMuted, isVideoOff }
 *
 * We satisfy that contract by delegating everything to useMediasoup
 * (which speaks to the server's mediasoup SFU) and reading
 * stream / mute state from callStore.
 */
import { useEffect, useCallback, useRef } from 'react';
import { useMediasoup } from '@/features/calls/hooks/useMediasoup';
import { useCallStore } from '@/features/calls/store/callStore';

export default function useWebRTC(roomCode) {
  const { joinRoom, closeAll, startScreenShare, stopScreenShare } = useMediasoup(roomCode);

  // Read reactive state from the zustand store
  const localStream  = useCallStore(s => s.localStream);
  const remoteStreams = useCallStore(s => s.remoteStreams);
  const screenStream = useCallStore(s => s.screenStream);
  const micMuted     = useCallStore(s => s.micMuted);
  const cameraOff    = useCallStore(s => s.cameraOff);
  const toggleMic    = useCallStore(s => s.toggleMic);
  const toggleCamera = useCallStore(s => s.toggleCamera);

  // Track whether we have already joined this room
  const joinedRef = useRef(false);

  // startMedia: join the SFU room (get local stream + produce tracks)
  const startMedia = useCallback(async () => {
    if (joinedRef.current) return;
    joinedRef.current = true;
    await joinRoom();
  }, [joinRoom]);

  // hangUp: close all transports and clean up
  const hangUp = useCallback(() => {
    closeAll();
    joinedRef.current = false;
  }, [closeAll]);

  // Mount: join; unmount: leave
  useEffect(() => {
    if (!roomCode) return;
    startMedia();
    return () => {
      closeAll();
      joinedRef.current = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode]);

  // Map store state → old hook API names
  return {
    localStream,
    remoteStreams,   // { producerId: { stream, isScreen, socketId, userId, user } }
    screenStream,
    startMedia,
    hangUp,
    toggleMute:  toggleMic,    // same as store.toggleMic
    toggleVideo: toggleCamera, // same as store.toggleCamera
    startScreenShare,
    stopScreenShare,
    isMuted:    micMuted,
    isVideoOff: cameraOff,
  };
}