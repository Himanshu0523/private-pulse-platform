import { useState, useEffect, useCallback } from 'react';
import { useSocket } from './useSocket';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './useAuth';
import { getRoom } from '@/features/rooms/api/rooms';
import EVENTS from '@/constants/socketEvents';
import { useCallStore } from '@/features/calls/store/callStore';

/**
 * useParticipants — manages the room participant roster
 *
 * Responsibilities:
 *   - Fetches initial roster from the REST API
 *   - Listens for real-time room-updated events
 *   - Handles hand-raise / lower-hand broadcasts
 *   - Handles forced-mute (disables own mic via callStore)
 *   - Handles forced-remove (navigates user out of meeting)
 *   - Provides host actions: muteParticipant, removeParticipant, muteAll, raiseHand, lowerHand
 *
 * The participant objects returned have this shape for the UI:
 *   { id, displayName, email, avatar, isMuted, isVideoOff, handRaised }
 */
export default function useParticipants(roomCode) {
  const socket = useSocket();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [participants, setParticipants] = useState([]);
  const [hostId, setHostId] = useState(null);

  // ─── MAP RAW DB PARTICIPANTS → UI SHAPE ──────────────────────────────────────
  const mapParticipants = useCallback((rawParticipants) => {
    if (!rawParticipants) return [];
    return rawParticipants.map(p => {
      const u = p.user || {};
      return {
        id: u._id || u,
        displayName: u.displayName || 'Participant',
        email: u.email || '',
        avatar: u.avatar || '',
        isMuted: !!p.isMuted,
        isVideoOff: !!p.isVideoOff,
        handRaised: !!p.handRaised,
      };
    });
  }, []);

  // ─── INITIAL FETCH ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!roomCode) return;
    getRoom(roomCode)
      .then((room) => {
        setParticipants(mapParticipants(room.participants));
        setHostId(room.host?._id || room.host);
      })
      .catch((err) => {
        console.warn('[useParticipants] Failed to fetch room:', err);
      });
  }, [roomCode, mapParticipants]);

  // ─── SOCKET LISTENERS ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !roomCode) return;

    // 1. Full roster update (from mute/remove/settings changes)
    const handleRoomUpdated = (data) => {
      if (data.participants) {
        setParticipants(mapParticipants(data.participants));
      }
      if (data.host) {
        setHostId(data.host._id || data.host);
      }
    };

    // 2. Hand raised by a participant
    const handleHandRaised = ({ userId: raisedUserId }) => {
      setParticipants(prev =>
        prev.map(p =>
          p.id === raisedUserId ? { ...p, handRaised: true } : p
        )
      );
    };

    // 3. Hand lowered
    const handleHandLowered = ({ userId: loweredUserId }) => {
      setParticipants(prev =>
        prev.map(p =>
          p.id === loweredUserId ? { ...p, handRaised: false } : p
        )
      );
    };

    // 4. Forced mute — host muted us remotely
    const handleForcedMute = ({ roomCode: mutedRoomCode }) => {
      if (mutedRoomCode !== roomCode) return;
      // Trigger mic mute via the callStore
      const store = useCallStore.getState();
      if (!store.micMuted) {
        store.toggleMic(); // Flip mic to muted
      }
    };

    // 5. Forced remove — host kicked us out
    const handleForcedRemove = ({ roomCode: removedRoomCode }) => {
      if (removedRoomCode !== roomCode) return;
      // Clean up media and navigate away
      const store = useCallStore.getState();
      // Stop local media tracks
      if (store.localStream) {
        store.localStream.getTracks().forEach(t => t.stop());
      }
      store.clearActiveCall();
      navigate('/rooms', { replace: true });
    };

    socket.on(EVENTS.ROOM_UPDATED, handleRoomUpdated);
    socket.on(EVENTS.HAND_RAISED, handleHandRaised);
    socket.on(EVENTS.HAND_LOWERED, handleHandLowered);
    socket.on(EVENTS.FORCED_MUTE, handleForcedMute);
    socket.on(EVENTS.FORCED_REMOVE, handleForcedRemove);

    return () => {
      socket.off(EVENTS.ROOM_UPDATED, handleRoomUpdated);
      socket.off(EVENTS.HAND_RAISED, handleHandRaised);
      socket.off(EVENTS.HAND_LOWERED, handleHandLowered);
      socket.off(EVENTS.FORCED_MUTE, handleForcedMute);
      socket.off(EVENTS.FORCED_REMOVE, handleForcedRemove);
    };
  }, [socket, roomCode, navigate, mapParticipants]);

  // ─── HOST ACTIONS ────────────────────────────────────────────────────────────

  const muteParticipant = useCallback((targetUserId) => {
    if (!socket) return;
    socket.emit(EVENTS.MUTE_PARTICIPANT, { roomCode, userId: targetUserId });
  }, [socket, roomCode]);

  const removeParticipant = useCallback((targetUserId) => {
    if (!socket) return;
    socket.emit(EVENTS.REMOVE_PARTICIPANT, { roomCode, userId: targetUserId });
  }, [socket, roomCode]);

  const muteAll = useCallback(() => {
    if (!socket) return;
    socket.emit(EVENTS.MUTE_ALL, roomCode);
  }, [socket, roomCode]);

  // ─── SELF ACTIONS ────────────────────────────────────────────────────────────

  const raiseHand = useCallback(() => {
    if (!socket) return;
    socket.emit(EVENTS.RAISE_HAND, roomCode);
  }, [socket, roomCode]);

  const lowerHand = useCallback((targetUserId) => {
    if (!socket) return;
    const uid = targetUserId || user?.id;
    socket.emit(EVENTS.LOWER_HAND, { roomCode, userId: uid });
  }, [socket, roomCode, user]);

  return {
    participants,
    hostId,
    muteParticipant,
    removeParticipant,
    muteAll,
    raiseHand,
    lowerHand,
  };
}