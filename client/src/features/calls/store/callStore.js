import { create } from 'zustand'

export const useCallStore = create((set) => ({
  // Active call
  activeCall: null,        // { callId, conversationId, type, isInitiator }
  localStream: null,
  remoteStreams: {},       // keyed by producerId → { stream, isScreen, socketId, userId }
  micMuted: false,
  cameraOff: false,
  
  // Screen Sharing
  screenStream: null,
  isScreenSharing: false,
  screenProducerId: null,

  // Participants roster  →  { socketId → { userId, socketId } }
  participants: {},

  setScreenStream: (stream) => set({ screenStream: stream, isScreenSharing: true }),
  clearScreenStream: () => set({ screenStream: null, isScreenSharing: false, screenProducerId: null }),
  setScreenProducerId: (id) => set({ screenProducerId: id }),

  // Shared Files
  sharedFiles: [],
  addSharedFile: (file) => set((state) => ({ sharedFiles: [...state.sharedFiles, file] })),

  // Incoming call popup
  incomingCall: null,      // { callId, from, conversationId, type }
  
  setActiveCall: (call) => set({ activeCall: call, remoteStreams: {}, sharedFiles: [], participants: {} }),
  clearActiveCall: () => set({
    activeCall: null,
    localStream: null,
    remoteStreams: {},
    screenStream: null,
    isScreenSharing: false,
    screenProducerId: null,
    sharedFiles: [],
    participants: {},
    micMuted: false,
    cameraOff: false,
  }),
  
  setLocalStream: (stream) => set({ localStream: stream }),

  addRemoteStream: (producerId, stream, isScreen = false, socketId = null, userId = null, user = null, consumerId = null) =>
    set((state) => {
      const newStreams = { ...state.remoteStreams }
      
      if (isScreen) {
        newStreams[producerId] = { stream, isScreen, socketId, userId, user, consumerId }
      } else {
        // Group camera/mic streams by socketId (or userId)
        const key = socketId || userId || producerId
        if (newStreams[key] && !newStreams[key].isScreen) {
          const existingStream = newStreams[key].stream
          stream.getTracks().forEach((track) => {
            if (!existingStream.getTracks().some((t) => t.id === track.id)) {
              existingStream.addTrack(track)
            }
          })
          newStreams[key] = { ...newStreams[key], stream: existingStream }
        } else {
          newStreams[key] = { stream, isScreen: false, socketId, userId, user, consumerId }
        }
      }

      return { remoteStreams: newStreams }
    }),

  removeRemoteStream: (producerId) =>
    set((state) => {
      const streams = { ...state.remoteStreams }
      delete streams[producerId]
      for (const [key, data] of Object.entries(streams)) {
        if (data.consumerId === producerId || key === producerId) {
          delete streams[key]
        }
      }
      return { remoteStreams: streams }
    }),

  /**
   * Remove ALL remote streams belonging to a specific socket (when they leave).
   */
  removeRemoteStreamsBySocket: (socketId) =>
    set((state) => {
      const streams = { ...state.remoteStreams }
      for (const [producerId, data] of Object.entries(streams)) {
        if (data.socketId === socketId) {
          delete streams[producerId]
        }
      }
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

  // ─── Participant roster management ─────────────────────────────────────────
  addParticipant: ({ socketId, userId, user }) =>
    set((state) => ({
      participants: { ...state.participants, [socketId]: { socketId, userId, user } },
    })),

  removeParticipant: (socketId) =>
    set((state) => {
      const participants = { ...state.participants }
      delete participants[socketId]
      return { participants }
    }),

  setParticipants: (list) =>
    set(() => {
      const participants = {}
      list.forEach(({ socketId, userId, user }) => {
        participants[socketId] = { socketId, userId, user }
      })
      return { participants }
    }),
}))