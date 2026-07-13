const callService = require('../services/call.service');
const notificationService = require('../services/notification.service');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const Call = require('../models/Call');
const mongoose = require('mongoose');

// Map to track call timeouts (callId -> timeout)
const callTimeouts = new Map();
const CALL_TIMEOUT = 30000; // 30 seconds to answer

module.exports = (socket, io) => {
  const userId = socket.userId;

  // 1. Initiate a call
  socket.on('call:start', async ({ conversationId, type = 'video', targetUserId }) => {
    try {
      // Validate conversation and participants
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return socket.emit('error', { message: 'Conversation not found' });
      if (!conversation.participants.includes(userId)) {
        return socket.emit('error', { message: 'Not a participant' });
      }

      // Determine participants (for group, we might use all participants except self)
      let participants = conversation.participants.map(p => p.toString());
      // For direct call, we might target specific user
      if (targetUserId) {
        if (!participants.includes(targetUserId)) {
          return socket.emit('error', { message: 'Target user not in conversation' });
        }
        participants = [targetUserId];
      } else {
        participants = participants.filter(id => id !== userId);
      }

      // Create call record
      const call = await callService.createCall({
        initiator: userId,
        conversation: conversationId,
        type,
        participants,
      });

      // Send callId back to initiator via callback (client uses socket.emit('call:start', data, callback))
      // Also emit as event for backward compatibility
      socket.emit('call:created', { callId: call._id });

      // Notify each participant
      for (const participantId of participants) {
        // Create notification for incoming call
        await notificationService.createNotification({
          recipient: participantId,
          type: 'incoming_call',
          referenceId: call._id,
          from: userId,
          conversation: conversationId,
          payload: { callId: call._id, type },
          io,
        });
        // Also emit a direct socket event (optional, but we can use notification)
        io.to(`user:${participantId}`).emit('call:incoming', {
          callId: call._id,
          from: userId,
          conversationId,
          type,
        });
      }

      // Set timeout for missed call
      const timeout = setTimeout(async () => {
        const updatedCall = await callService.missCall(call._id);
        // Notify initiator and participants about missed call
        for (const participantId of participants) {
          io.to(`user:${participantId}`).emit('call:missed', { callId: call._id });
          // Create missed call notification (already handled above? We'll create missed notification)
          await notificationService.createNotification({
            recipient: participantId,
            type: 'missed_call',
            referenceId: call._id,
            from: userId,
            conversation: conversationId,
            payload: { callId: call._id },
            io,
          });
        }
        callTimeouts.delete(call._id.toString());
      }, CALL_TIMEOUT);

      callTimeouts.set(call._id.toString(), timeout);
    } catch (error) {
      console.error('Error starting call:', error);
      socket.emit('error', { message: 'Failed to start call' });
    }
  });

  // 2. Accept call (called by callee)
  socket.on('call:accept', async ({ callId }) => {
    try {
      // Find call and ensure user is a participant
      const call = await Call.findById(callId);
      if (!call) return socket.emit('error', { message: 'Call not found' });
      if (!call.participants.some(p => p.toString() === userId) && call.initiator.toString() !== userId) {
        return socket.emit('error', { message: 'Not authorized' });
      }
      if (call.status !== 'pending') return socket.emit('error', { message: 'Call already handled' });

      // Accept the call
      const updatedCall = await callService.acceptCall(callId);
      // Clear timeout
      const timeout = callTimeouts.get(callId);
      if (timeout) clearTimeout(timeout);
      callTimeouts.delete(callId);

      // Notify initiator and other participants
      const otherParticipants = call.participants.filter(id => id.toString() !== userId);
      for (const pid of [call.initiator.toString(), ...otherParticipants]) {
        io.to(`user:${pid}`).emit('call:accepted', { callId, answeredBy: userId });
      }
      // Also emit to the caller specifically (maybe they are in a different room)
    } catch (error) {
      console.error('Error accepting call:', error);
      socket.emit('error', { message: 'Failed to accept call' });
    }
  });

  // 3. Reject call (callee explicitly rejects)
  socket.on('call:reject', async ({ callId }) => {
    try {
      const call = await Call.findById(callId);
      if (!call) return socket.emit('error', { message: 'Call not found' });
      if (!call.participants.some(p => p.toString() === userId)) {
        return socket.emit('error', { message: 'Not authorized' });
      }
      if (call.status !== 'pending') return socket.emit('error', { message: 'Call already handled' });

      // Reject the call
      await callService.rejectCall(callId);
      // Clear timeout
      const timeout = callTimeouts.get(callId);
      if (timeout) clearTimeout(timeout);
      callTimeouts.delete(callId);

      // Notify initiator
      io.to(`user:${call.initiator}`).emit('call:rejected', { callId, rejectedBy: userId });
    } catch (error) {
      console.error('Error rejecting call:', error);
      socket.emit('error', { message: 'Failed to reject call' });
    }
  });

  // 4. End call (either party)
  socket.on('call:end', async ({ callId }) => {
    try {
      const call = await Call.findById(callId);
      if (!call) return socket.emit('error', { message: 'Call not found' });
      if (!call.participants.some(p => p.toString() === userId) && call.initiator.toString() !== userId) {
        return socket.emit('error', { message: 'Not authorized' });
      }
      if (call.status !== 'accepted') return; // maybe already ended

      // End the call and calculate duration
      const updatedCall = await callService.endCall(callId);

      // Clear timeout (just in case)
      const timeout = callTimeouts.get(callId);
      if (timeout) clearTimeout(timeout);
      callTimeouts.delete(callId);

      // Notify all participants
      const allParticipants = [...call.participants.map(p => p.toString()), call.initiator.toString()];
      for (const pid of allParticipants) {
        io.to(`user:${pid}`).emit('call:ended', { callId, duration: updatedCall.duration });
      }
    } catch (error) {
      console.error('Error ending call:', error);
      socket.emit('error', { message: 'Failed to end call' });
    }
  });

  // On disconnect, clean up call timeouts (optional)
  socket.on('disconnect', () => {
    // We could check if this user had any pending calls as initiator and mark as missed
    // But we have the timeout mechanism, so it's fine.
  });
};