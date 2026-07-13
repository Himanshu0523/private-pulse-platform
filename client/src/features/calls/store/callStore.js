import { create } from 'zustand'

export const useCallStore = create((set, get) => ({
  // Active call
  activeCall: null,        // { callId, conversationId, type, isInitiator }
  localStream: null,
  remoteStreams: {},       // keyed by producerId or socketId
  micMuted: false,
  cameraOff: false,
  
  // Incoming call popup
  incomingCall: null,      // { callId, from, conversationId, type }
  
  setActiveCall: (call) => set({ activeCall: call, remoteStreams: {} }),
  clearActiveCall: () => set({ activeCall: null, localStream: null, remoteStreams: {} }),
  
  setLocalStream: (stream) => set({ localStream: stream }),
  addRemoteStream: (producerId, stream) =>
    set((state) => ({
      remoteStreams: { ...state.remoteStreams, [producerId]: stream },
    })),
  removeRemoteStream: (producerId) =>
    set((state) => {
      const streams = { ...state.remoteStreams }
      delete streams[producerId]
      return { remoteStreams: streams }
    }),
  
  toggleMic: () => set((state) => {
    state.localStream?.getAudioTracks().forEach(t => t.enabled = !t.enabled)
    return { micMuted: !state.micMuted }
  }),
  toggleCamera: () => set((state) => {
    state.localStream?.getVideoTracks().forEach(t => t.enabled = !t.enabled)
    return { cameraOff: !state.cameraOff }
  }),
  
  setIncomingCall: (call) => set({ incomingCall: call }),
  clearIncomingCall: () => set({ incomingCall: null }),
}))