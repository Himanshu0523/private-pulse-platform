const Transcript = require('../models/Transcript');
const User = require('../models/User');
const { transcribeAudioChunk } = require('../services/speech.service');
const { extractAndSaveActionItems } = require('../services/actionItem.service');

// In-memory buffer to accumulate transcript chunks per room for AI summarization
const roomTranscriptBuffer = new Map();

/**
 * Helper to fetch room participants if socket.roomParticipants is unpopulated
 */
const getRoomParticipants = async (io, roomId) => {
  try {
    const roomName = `room:${roomId}`;
    const socketIds = io.sockets.adapter.rooms.get(roomName);
    if (!socketIds || socketIds.size === 0) return [];

    const userIds = [];
    for (const sId of socketIds) {
      const targetSocket = io.sockets.sockets.get(sId);
      if (targetSocket?.user?._id) {
        userIds.push(targetSocket.user._id);
      }
    }

    if (userIds.length === 0) return [];
    return await User.find({ _id: { $in: userIds } }).select('displayName username avatar').lean();
  } catch (err) {
    console.error('Error fetching room participants:', err);
    return [];
  }
};

const registerTranscriptHandlers = (io, socket) => {
  socket.on('meeting:audio-chunk', async ({ roomId, audioData, mimeType }) => {
    try {
      if (!roomId || !audioData) return;

      const buffer = Buffer.from(audioData);
      let text = '';

      try {
        text = await transcribeAudioChunk(buffer, mimeType);
      } catch (sttError) {
        console.error('STT Error:', sttError.message);
        // Error handling for transcription failures: notify the client
        socket.emit('meeting:transcript-error', {
          message: 'Audio transcription temporarily failed.',
          timestamp: new Date(),
        });
        return;
      }

      if (!text || text.trim() === '') return;

      const speakerName = socket.user?.displayName || socket.user?.username || 'Participant';
      const speakerId = socket.user?._id || socket.user?.id;

      const transcriptDoc = await Transcript.create({
        roomId,
        speakerId,
        speakerName,
        text,
      });

      // Broadcast live transcript line to all participants in room
      io.to(`room:${roomId}`).emit('meeting:transcript', transcriptDoc);

      // Accumulate text for periodic Action Item extraction
      if (!roomTranscriptBuffer.has(roomId)) {
        roomTranscriptBuffer.set(roomId, []);
      }
      const bufferList = roomTranscriptBuffer.get(roomId);
      bufferList.push(`${speakerName}: ${text}`);

      // Trigger action item check every 5 accumulated lines
      if (bufferList.length >= 5) {
        const combinedText = bufferList.join('\n');
        roomTranscriptBuffer.set(roomId, []); // reset buffer

        // Async non-blocking AI call to extract action items
        (async () => {
          const participants = socket.roomParticipants?.length > 0
            ? socket.roomParticipants
            : await getRoomParticipants(io, roomId);

          return extractAndSaveActionItems(roomId, combinedText, speakerId, participants);
        })()
          .then((actionItems) => {
            if (actionItems && actionItems.length > 0) {
              io.to(`room:${roomId}`).emit('meeting:actionItems', actionItems);
            }
          })
          .catch((err) => {
            console.error('Non-blocking Action Item extraction error:', err);
          });
      }
    } catch (err) {
      console.error('Error handling live audio chunk:', err);
      socket.emit('meeting:transcript-error', { message: 'Failed to process audio chunk.' });
    }
  });
};

module.exports = {
  registerTranscriptHandlers,
};