const callService = require('../services/call.service');
const notificationService = require('../services/notification.service');
const { presenceService, STATUS } = require('../services/presence.service');
const Conversation = require('../models/Conversation');
const Call = require('../models/Call');
const Room = require('../models/Room');
const { pub } = require('../utils/redis');
const EVENTS = require('../constants/socketEvents');

const callTimeouts = new Map();
const CALL_TIMEOUT = 30000;

module.exports = (socket, io) => {
  const userId = socket.userId;
  if (!userId) return;

  // 1. Initiate a call
  socket.on(EVENTS.CALL_START, async ({ conversationId, type = 'video', targetUserId }) => {
    try {
      console.log(`📞 CALL_START from ${userId}`, { conversationId, type, targetUserId });

      if (!['audio', 'video'].includes(type)) {
        return socket.emit(EVENTS.CALL_ERROR, { message: 'Invalid call type' });
      }

      // Check for existing pending/accepted call in this conversation
      const existingCall = await Call.findOne({
        conversation: conversationId,
        status: { $in: ['pending', 'accepted'] }
      });
      if (existingCall) {
        return socket.emit(EVENTS.CALL_ERROR, { message: 'Call already exists in this conversation' });
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return socket.emit(EVENTS.CALL_ERROR, { message: 'Conversation not found' });

      if (!conversation.participants.some(p => p.user.toString() === userId)) {
        return socket.emit(EVENTS.CALL_ERROR, { message: 'Not a participant' });
      }

      // Determine participants as array of user IDs (strings)
      let participantIds = conversation.participants.map(p => p.user.toString());
      if (targetUserId) {
        if (!participantIds.includes(targetUserId)) {
          return socket.emit(EVENTS.CALL_ERROR, { message: 'Target user not in conversation' });
        }
        participantIds = [targetUserId];
      } else {
        participantIds = participantIds.filter(id => id !== userId);
      }

      console.log('👥 Participants:', participantIds);

      const crypto = require('crypto');
      const roomCode = crypto.randomBytes(4).toString('hex').toUpperCase();
      // Create a Room for this call
      const room = new Room({
        conversation: conversationId,
        host: userId,
        roomCode: roomCode,
        type: 'instant',
      });
      await room.save();

      // Build participants array of objects
      const participantsData = participantIds.map(id => ({
        user: id,
        joinedAt: id === userId ? new Date() : null,
        leftAt: null
      }));

      // Create the Call document
      const call = new Call({
        room: room._id,
        participants: participantsData,
        type,
        status: 'pending',
        initiator: userId,
        conversation: conversationId,
        startedAt: null,
        endedAt: null,
        duration: 0,
      });
      await call.save();

      // Update room with callId
      room.callId = call._id;
      await room.save();

      // Emit back to caller
      socket.emit(EVENTS.CALL_CREATED, { callId: call._id });

      // Get presence statuses
      let participantStatuses = {};
      try {
        participantStatuses = await presenceService.getMultipleStatuses(participantIds);
      } catch (err) {
        console.error('Batch presence check failed:', err);
      }

      // Notify all participants (including caller? we only notify others, but caller already knows)
      const notifyPromises = participantIds.map(async (participantId) => {
        // 🔥 CRITICAL FIX: Direct Socket.IO emit to the participant
        io.to(`user:${participantId}`).emit(EVENTS.CALL_INCOMING, {
          callId: call._id,
          from: userId,
          conversationId,
          type,
        });

        const presence = participantStatuses[participantId];
        const tasks = [
          notificationService.createNotification({
            recipient: participantId,
            type: 'incoming_call',
            referenceId: call._id,
            from: userId,
            conversation: conversationId,
            payload: { callId: call._id, type },
            io,
          })
        ];

        if (presence && presence.status !== STATUS.OFFLINE) {
          tasks.push(
            pub.publish(`user:${participantId}`, JSON.stringify({
              event: EVENTS.CALL_INCOMING,
              payload: { callId: call._id, from: userId, conversationId, type }
            }))
          );
        }
        await Promise.allSettled(tasks);
      });
      await Promise.allSettled(notifyPromises);

      // Timeout to mark as missed
      const timeout = setTimeout(async () => {
        try {
          const checkCall = await Call.findById(call._id);
          if (!checkCall || checkCall.status !== 'pending') return;

          await callService.missCall(call._id);

          const missedPromises = participantIds.map(async (participantId) => {
            const tasks = [
              notificationService.createNotification({
                recipient: participantId,
                type: 'missed_call',
                referenceId: call._id,
                from: userId,
                conversation: conversationId,
                payload: { callId: call._id },
                io,
              }),
              pub.publish(`user:${participantId}`, JSON.stringify({
                event: EVENTS.CALL_MISSED,
                payload: { callId: call._id, conversationId, type }
              }))
            ];
            await Promise.allSettled(tasks);
          });
          await Promise.allSettled(missedPromises);
        } catch (err) {
          console.error('Missed call timeout error:', err);
        } finally {
          callTimeouts.delete(call._id.toString());
        }
      }, CALL_TIMEOUT);

      callTimeouts.set(call._id.toString(), timeout);

    } catch (error) {
      console.error('Error starting call:', error);
      socket.emit(EVENTS.CALL_ERROR, { message: 'Failed to start call' });
    }
  });

  // 2. Accept call
  socket.on(EVENTS.CALL_ACCEPT, async ({ callId }) => {
    try {
      const call = await Call.findById(callId);
      if (!call) return socket.emit(EVENTS.CALL_ERROR, { message: 'Call not found' });

      // 🔥 FIX: use p.user
      if (!call.participants.some(p => p.user.toString() === userId) && call.initiator.toString() !== userId) {
        return socket.emit(EVENTS.CALL_ERROR, { message: 'Not authorized' });
      }
      if (call.status !== 'pending') return socket.emit(EVENTS.CALL_ERROR, { message: 'Call already handled' });

      await callService.acceptCall(callId);

      // Build target list
      const otherParticipants = call.participants.filter(p => p.user.toString() !== userId).map(p => p.user.toString());
      const notifyTargets = [...new Set([
        call.initiator.toString(),
        ...otherParticipants
      ])];

      // Emit directly via Socket.IO as well
      notifyTargets.forEach(pid => {
        io.to(`user:${pid}`).emit(EVENTS.CALL_ACCEPTED, {
          callId,
          answeredBy: userId,
          conversationId: call.conversation,
          type: call.type
        });
      });

      // Redis for multi-server
      const acceptPromises = notifyTargets.map(pid =>
        pub.publish(`user:${pid}`, JSON.stringify({
          event: EVENTS.CALL_ACCEPTED,
          payload: { callId, answeredBy: userId, conversationId: call.conversation, type: call.type }
        }))
      );
      await Promise.allSettled(acceptPromises);
    } catch (error) {
      console.error('Error accepting call:', error);
      socket.emit(EVENTS.CALL_ERROR, { message: 'Failed to accept call' });
    } finally {
      const timeout = callTimeouts.get(callId);
      if (timeout) {
        clearTimeout(timeout);
        callTimeouts.delete(callId);
      }
    }
  });

  // 3. Reject call
  socket.on(EVENTS.CALL_REJECT, async ({ callId }) => {
    try {
      const call = await Call.findById(callId);
      if (!call) return socket.emit(EVENTS.CALL_ERROR, { message: 'Call not found' });

      // 🔥 FIX: use p.user
      if (!call.participants.some(p => p.user.toString() === userId)) {
        return socket.emit(EVENTS.CALL_ERROR, { message: 'Not authorized' });
      }
      if (call.status !== 'pending') return socket.emit(EVENTS.CALL_ERROR, { message: 'Call already handled' });

      await callService.rejectCall(callId);

      const allParticipants = [...new Set([
        call.initiator.toString(),
        ...call.participants.map(p => p.user.toString())
      ])];
      const notifyTargets = allParticipants.filter(id => id !== userId);

      // Direct Socket.IO emit
      notifyTargets.forEach(pid => {
        io.to(`user:${pid}`).emit(EVENTS.CALL_REJECTED, {
          callId,
          rejectedBy: userId,
          conversationId: call.conversation,
          type: call.type
        });
      });

      const rejectPromises = notifyTargets.map(pid =>
        pub.publish(`user:${pid}`, JSON.stringify({
          event: EVENTS.CALL_REJECTED,
          payload: { callId, rejectedBy: userId, conversationId: call.conversation, type: call.type }
        }))
      );
      await Promise.allSettled(rejectPromises);
    } catch (error) {
      console.error('Error rejecting call:', error);
      socket.emit(EVENTS.CALL_ERROR, { message: 'Failed to reject call' });
    } finally {
      const timeout = callTimeouts.get(callId);
      if (timeout) {
        clearTimeout(timeout);
        callTimeouts.delete(callId);
      }
    }
  });

  // 4. End call
  socket.on(EVENTS.CALL_END, async ({ callId }) => {
    try {
      const call = await Call.findById(callId);
      if (!call) return socket.emit(EVENTS.CALL_ERROR, { message: 'Call not found' });

      // 🔥 FIX: use p.user
      if (!call.participants.some(p => p.user.toString() === userId) && call.initiator.toString() !== userId) {
        return socket.emit(EVENTS.CALL_ERROR, { message: 'Not authorized' });
      }

      if (call.status === 'ended') {
        return socket.emit(EVENTS.CALL_ERROR, { message: 'Call already ended' });
      }
      if (!['pending', 'accepted'].includes(call.status)) return;

      const updatedCall = await callService.endCall(callId);

      const allParticipants = [...new Set([
        call.initiator.toString(),
        ...call.participants.map(p => p.user.toString())
      ])];

      // Direct Socket.IO emit
      allParticipants.forEach(pid => {
        io.to(`user:${pid}`).emit(EVENTS.CALL_ENDED, {
          callId,
          duration: updatedCall?.duration || 0,
          conversationId: call.conversation,
          type: call.type
        });
      });

      const endPromises = allParticipants.map(pid =>
        pub.publish(`user:${pid}`, JSON.stringify({
          event: EVENTS.CALL_ENDED,
          payload: { callId, duration: updatedCall?.duration || 0, conversationId: call.conversation, type: call.type }
        }))
      );
      await Promise.allSettled(endPromises);
    } catch (error) {
      console.error('Error ending call:', error);
      socket.emit(EVENTS.CALL_ERROR, { message: 'Failed to end call' });
    } finally {
      const timeout = callTimeouts.get(callId);
      if (timeout) {
        clearTimeout(timeout);
        callTimeouts.delete(callId);
      }
    }
  });

  // 5. File Sharing in Call
  socket.on(EVENTS.CALL_FILE_SHARE, async ({ callId, file }) => {
    try {
      const call = await Call.findById(callId);
      if (!call) return;

      const allParticipants = [...new Set([
        call.initiator.toString(),
        ...call.participants.map(p => p.user.toString())
      ])];
      const notifyTargets = allParticipants.filter(id => id !== userId);

      // Direct Socket.IO emit
      notifyTargets.forEach(pid => {
        io.to(`user:${pid}`).emit(EVENTS.CALL_FILE_RECEIVED, {
          callId,
          file,
          senderId: userId
        });
      });

      const sharePromises = notifyTargets.map(pid =>
        pub.publish(`user:${pid}`, JSON.stringify({
          event: EVENTS.CALL_FILE_RECEIVED,
          payload: { callId, file, senderId: userId }
        }))
      );
      await Promise.allSettled(sharePromises);
    } catch (err) {
      console.error('Error sharing file in call:', err);
    }
  });

  // 6. Cleanup on Disconnect
  socket.on(EVENTS.DISCONNECT, async () => {
    try {
      const pendingCalls = await Call.find({ initiator: userId, status: 'pending' });

      for (const call of pendingCalls) {
        await callService.missCall(call._id);

        const timeout = callTimeouts.get(call._id.toString());
        if (timeout) {
          clearTimeout(timeout);
          callTimeouts.delete(call._id.toString());
        }

        const targets = [...new Set(call.participants.map(p => p.user.toString()))];
        const missPromises = targets.map(async (pid) => {
          await pub.publish(`user:${pid}`, JSON.stringify({
            event: EVENTS.CALL_MISSED,
            payload: { callId: call._id, conversationId: call.conversation, type: call.type }
          }));
        });

        await Promise.allSettled(missPromises);
      }
    } catch (err) {
      console.error('Disconnect call cleanup error:', err);
    }
  });
};