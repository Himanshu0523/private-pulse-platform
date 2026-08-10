// src/constants/socketEvents.js
// Single source of truth — must match server/src/constants/socketEvents.js
const EVENTS = Object.freeze({
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error',

  // Chat Events
  JOIN_CHAT: 'join-chat',
  LEAVE_CHAT: 'leave-chat',
  SEND_MESSAGE: 'sendMessage',
  RECEIVE_MESSAGE: 'receiveMessage',
  MESSAGE_SENT: 'messageSent',
  MESSAGE_DELIVERED: 'messageDelivered',
  MESSAGE_SEEN: 'messageSeen',
  MESSAGE_EDITED: 'messageEdited',
  MESSAGE_DELETED: 'messageDeleted',
  REACTION_UPDATED: 'reactionUpdated',
  TYPING: 'typing',
  STOP_TYPING: 'stopTyping',
  CHAT_ERROR: 'chat:error',

  // Conversation Events
  CONVERSATION_UPDATED: 'conversation-updated',
  NEW_CONVERSATION: 'new-conversation',

  // Call Events
  CALL_START: 'call:start',
  CALL_CREATED: 'call:created',
  CALL_INCOMING: 'call:incoming',
  CALL_ACCEPT: 'call:accept',
  CALL_ACCEPTED: 'call:accepted',
  CALL_REJECT: 'call:reject',
  CALL_REJECTED: 'call:rejected',
  CALL_END: 'call:end',
  CALL_ENDED: 'call:ended',
  CALL_MISSED: 'call:missed',
  CALL_ERROR: 'call:error',
  CALL_FILE_SHARE: 'call:file:share',
  CALL_FILE_RECEIVED: 'call:file:received',

  // Mediasoup Room Events (multi-user signaling)
  MS_JOIN_ROOM: 'ms:joinRoom',
  MS_ROOM_JOINED: 'ms:roomJoined',
  MS_CREATE_TRANSPORT: 'ms:createTransport',
  MS_CONNECT_TRANSPORT: 'ms:connectTransport',
  MS_PRODUCE: 'ms:produce',
  MS_CONSUME: 'ms:consume',
  MS_RESUME_CONSUMER: 'ms:resumeConsumer',
  MS_CLOSE_PRODUCER: 'ms:closeProducer',
  MS_NEW_PRODUCER: 'ms:newProducer',
  MS_PRODUCER_CLOSED: 'ms:producerClosed',
  MS_PARTICIPANT_JOINED: 'ms:participantJoined',
  MS_PARTICIPANT_LEFT: 'ms:participantLeft',
  MS_EXISTING_PRODUCERS: 'ms:existingProducers',
  MS_SCREEN_SHARE_STOPPED: 'ms:screenShareStopped',
  MS_LEAVE_ROOM: 'ms:leaveRoom',
  MS_GET_ROOM_INFO: 'ms:getRoomInfo',
  MS_SET_PREFERRED_LAYERS: 'ms:setPreferredLayers',

  // Room Management Events (participant controls)
  ROOM_UPDATED: 'room-updated',
  MUTE_PARTICIPANT: 'mute-participant',
  REMOVE_PARTICIPANT: 'remove-participant',
  RAISE_HAND: 'raise-hand',
  LOWER_HAND: 'lower-hand',
  MUTE_ALL: 'mute-all',
  PARTICIPANT_MUTED: 'participant-muted',
  PARTICIPANT_REMOVED: 'participant-removed',
  HAND_RAISED: 'hand-raised',
  HAND_LOWERED: 'hand-lowered',
  FORCED_MUTE: 'forced-mute',
  FORCED_REMOVE: 'forced-remove',

  // Presence Events
  STATUS_UPDATE: 'status:update',
});

export default EVENTS;