import { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from './useSocket';

export default function useWebRTC(roomCode) {
  const socket = useSocket();
  const [localStream, setLocalStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});   // note the plural
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const peersRef = useRef({});

  // --- get user media ---
  const startMedia = useCallback(async (audio = true, video = true) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio, video });
      setLocalStream(stream);
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      return null;
    }
  }, []);

  // --- auto‑start media on mount ---
  useEffect(() => {
    startMedia();
    // Cleanup when leaving the room
    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [startMedia]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- toggle mute / video ---
  const toggleMute = useCallback(() => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  }, [localStream]);

  // --- screen sharing (placeholder) ---
  const startScreenShare = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      setScreenStream(stream);
      // In a full implementation you'd replace the video track in peer connections
    } catch (error) {
      console.error('Screen sharing error:', error);
    }
  }, []);

  const stopScreenShare = useCallback(() => {
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
      setScreenStream(null);
    }
  }, [screenStream]);

  // --- hang up ---
  const hangUp = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    if (screenStream) {
      screenStream.getTracks().forEach(track => track.stop());
    }
    // Close all peer connections
    Object.values(peersRef.current).forEach(pc => pc.close());
    peersRef.current = {};
    setLocalStream(null);
    setScreenStream(null);
    setRemoteStreams({});
  }, [localStream, screenStream]);

  // --- return everything the UI expects ---
  return {
    localStream,
    remoteStreams,      // this must be named "remoteStreams"
    screenStream,
    startMedia,
    startScreenShare,
    stopScreenShare,
    toggleMute,
    toggleVideo,
    hangUp,
    isMuted,
    isVideoOff,
  };
}