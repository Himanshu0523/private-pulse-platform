const Call = require('../models/Call');
const notificationService = require('./notification.service');

class CallService {
  // Create a new call record (pending)
  async createCall({ initiator, conversation, type = 'video', participants }) {
    const call = await Call.create({
      initiator,
      conversation,
      type,
      participants,
      status: 'pending',
    });
    return call;
  }

  // Accept a call (set status to accepted and record start time)
  async acceptCall(callId) {
    const call = await Call.findById(callId);
    if (!call) throw new Error('Call not found');
    if (call.status !== 'pending') throw new Error('Call already handled');
    call.status = 'accepted';
    call.startedAt = new Date();
    await call.save();
    return call;
  }

  // Reject a call (set status to rejected)
  async rejectCall(callId) {
    const call = await Call.findById(callId);
    if (!call) throw new Error('Call not found');
    if (call.status !== 'pending') throw new Error('Call already handled');
    call.status = 'rejected';
    call.endedAt = new Date();
    await call.save();
    return call;
  }

  // Mark a call as missed (after timeout)
  async missCall(callId) {
    const call = await Call.findById(callId);
    if (!call) throw new Error('Call not found');
    if (call.status !== 'pending') return call; // already handled
    call.status = 'missed';
    call.endedAt = new Date();
    await call.save();
    return call;
  }

  // End an active call (calculate duration)
  async endCall(callId) {
    const call = await Call.findById(callId);
    if (!call) throw new Error('Call not found');
    if (call.status !== 'accepted') throw new Error('Call not in progress');
    call.status = 'ended';
    call.endedAt = new Date();
    if (call.startedAt) {
      call.duration = Math.floor((call.endedAt - call.startedAt) / 1000);
    }
    await call.save();
    return call;
  }

  // Get call history for a user with pagination
  async getUserCalls(userId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [calls, total] = await Promise.all([
      Call.find({ participants: userId })
        .populate('initiator', 'displayName email avatar')
        .populate('participants', 'displayName email avatar')
        .populate('conversation', 'groupName isGroup')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Call.countDocuments({ participants: userId }),
    ]);
    return { calls, total, page, limit, pages: Math.ceil(total / limit) };
  }

  // Get a single call by ID with authorization check
  async getCallById(callId, userId) {
    const call = await Call.findOne({ _id: callId, participants: userId })
      .populate('initiator', 'displayName email avatar')
      .populate('participants', 'displayName email avatar')
      .populate('conversation', 'groupName isGroup');
    return call;
  }
}

module.exports = new CallService();