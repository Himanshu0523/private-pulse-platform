import { create } from 'zustand';

export const useCallStore = create((set) => ({
  activeCall: null,
  incomingCall: null,
  participants: [],
  isAudioMuted: false,
  isVideoMuted: false,
  isScreenSharing: false,
  callDurationSec: 0,

  setActiveCall: (call) => set({ activeCall: call }),

  setIncomingCall: (incoming) => set({ incomingCall: incoming }),

  clearIncomingCall: () => set({ incomingCall: null }),

  endCall: () =>
    set({
      activeCall: null,
      incomingCall: null,
      participants: [],
      isAudioMuted: false,
      isVideoMuted: false,
      isScreenSharing: false,
      callDurationSec: 0,
    }),

  setParticipants: (participants) => set({ participants }),

  addParticipant: (participant) =>
    set((state) => ({
      participants: [...state.participants.filter((p) => p.userId !== participant.userId), participant],
    })),

  removeParticipant: (userId) =>
    set((state) => ({
      participants: state.participants.filter((p) => p.userId !== userId),
    })),

  toggleAudio: () => set((state) => ({ isAudioMuted: !state.isAudioMuted })),
  toggleVideo: () => set((state) => ({ isVideoMuted: !state.isVideoMuted })),
  toggleScreenShare: () => set((state) => ({ isScreenSharing: !state.isScreenSharing })),

  setAudioMuted: (isMuted) => set({ isAudioMuted: isMuted }),
  setVideoMuted: (isMuted) => set({ isVideoMuted: isMuted }),
  setScreenSharing: (isSharing) => set({ isScreenSharing: isSharing }),
  incrementDuration: () => set((state) => ({ callDurationSec: state.callDurationSec + 1 })),
}));
