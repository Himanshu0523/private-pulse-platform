const Call = require('../models/Call');
const mongoose = require('mongoose');
const cache = require('./cache.service');
const notificationService = require('./notification.service');

class CallService {

  validateId(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) throw new Error('Invalid ID');
  }

  async invalidateParticipants(participants) {
    try {
      const ids = [...new Set(participants.map(p => p.toString()))];
      await Promise.all(ids.map(id => cache.invalidatePattern(`calls:${id}:*`)));
    } catch (error) {
      console.error('Cache invalidation error:', error)
    }
  }
  
  async updateStatus(callId , fromStatus , toStatus , extraUpdate = {}) {
    this.validateId(callId);
    const call = await Call.findOneAndUpdate(
      { _id: callId , status: fromStatus },
      { $set: { status: toStatus , ...extraUpdate }},
      { returnDocument: 'after' }
    );

    if (!call) throw new Error(`Call ${callId} could not transition from ${fromStatus} to ${toStatus}`)
      
    await cache.invalidatePattern(`calls:${call.initiator}:*`);
    return call;
  }
  
  // Create a new call record (pending)
  async createCall({ initiator, conversation, type = 'video', participants }) {
    const call = await Call.create({
      initiator,
      conversation,
      type,
      participants,
      status: 'pending',
    });
    await cache.invalidatePattern(`calls:${initiator.toString()}:*`);
    return call;
  }

  // Accept a call (set status to accepted and record start time)
  async acceptCall(callId) {
    return await this.updateStatus(callId, 'pending', 'accepted', { startedAt: new Date() });
  }

  // Reject a call (set status to rejected)
  async rejectCall(callId) {
    return await this.updateStatus(callId, 'pending', 'rejected', { endedAt: new Date() });
  }

  // Mark a call as missed (after timeout)
  async missCall(callId) {
    return await this.updateStatus(callId, 'pending', 'missed', { endedAt: new Date() });
  }

  // End an active call (calculate duration)
  async endCall(callId) {
    const call = await Call.findOne({ _id: callId, status: 'accepted' });
    if (!call) throw new Error(`Active call ${callId} not found`);
    
    const duration = Math.floor((new Date() - (call.startedAt || new Date())) / 1000);
    return await this.updateStatus(callId, 'accepted', 'ended', { endedAt: new Date(), duration });
  }

  // Get call history for a user with pagination
  async getUserCalls(userId, page = 1, limit = 20) {
    this.validateId(userId);
    
    // clamped pagination + caching    
    page = Math.max(1 , page);
    limit = Math.min(Math.max(1 , limit), 100);
    const skip = (page - 1) * limit;

    const cacheKey = `calls:${userId}:${page}:${limit}`
    
    return await cache.getOrSet(cacheKey, async () => {
      const [calls, total] = await Promise.all([
        Call.find({ "participants.user" : userId })
          .populate('initiator', 'displayName email avatar')
          .populate("participants.user", 'displayName email avatar')
          .populate('conversation', 'groupName isGroup')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Call.countDocuments({ "participants.user" : userId }),
      ]);

      return { calls, total, page, limit, pages: Math.ceil(total / limit) };
    })
  }

  // Get a single call by ID with authorization check
  async getCallById(callId, userId) {
    this.validateId(callId);
    const call = await Call.findOne({ _id: callId, "participants.user" : userId })
      .populate('initiator', 'displayName email avatar')
      .populate("participants.user", 'displayName email avatar')
      .populate('conversation', 'groupName isGroup')
      .lean();
    return call;
  }
}

module.exports = new CallService();