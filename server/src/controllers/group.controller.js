const Conversation = require('../models/Conversation');
const User = require('../models/User');
const Message = require('../models/Message');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');

// Helper: check if user is admin
const isAdmin = (conversation, userId) => {
  return conversation.admins.some(id => id.toString() === userId.toString());
};

// 1. Create a group
exports.createGroup = async (req, res) => {
  try {
    const { groupName, participants } = req.body; // participants: array of userIds
    const userId = req.user.id;

    if (!groupName || !participants || !Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({ success: false, message: 'Group name and at least one participant required.' });
    }

    // Ensure no duplicates and exclude self
    const uniqueParticipants = [...new Set(participants.map(id => id.toString()))];
    if (uniqueParticipants.includes(userId)) {
      return res.status(400).json({ success: false, message: 'Cannot include yourself as a participant.' });
    }

    // Check if all participants exist
    const users = await User.find({ _id: { $in: uniqueParticipants } });
    if (users.length !== uniqueParticipants.length) {
      return res.status(400).json({ success: false, message: 'One or more users not found.' });
    }

    const allParticipants = [userId, ...uniqueParticipants];

    // Create group conversation
    const conversation = await Conversation.create({
      participants: allParticipants,
      isGroup: true,
      groupName: groupName.trim(),
      createdBy: userId,
      admins: [userId], // creator is admin
    });

    // Populate participants
    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'displayName email avatar')
      .populate('admins', 'displayName email avatar')
      .populate('createdBy', 'displayName email avatar');

    // Emit socket event: new group created for all participants
    req.io.to(conversation._id.toString()).emit('groupCreated', {
      conversation: populated,
    });

    // Also emit a system message (optional)
    const systemMessage = await Message.create({
      conversation: conversation._id,
      sender: userId,
      content: `${req.user.displayName} created the group "${groupName}"`,
      type: 'system',
    });

    await logAction(req.user.id, 'CREATE_GROUP', req, { groupName, participants: uniqueParticipants }, true);

    return res.status(201).json({
      success: true,
      conversation: populated,
    });
  } catch (error) {
    console.error('Create Group Error:', error);
    await logAction(req.user.id, 'CREATE_GROUP', req, { groupName: req.body.groupName, participants: req.body.participants }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// 2. Rename group (admin only)
exports.renameGroup = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { groupName } = req.body;
    const userId = req.user.id;

    if (!groupName) return res.status(400).json({ success: false, message: 'New group name required.' });

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (!conversation.isGroup) return res.status(400).json({ success: false, message: 'Not a group chat.' });

    if (!isAdmin(conversation, userId)) {
      return res.status(403).json({ success: false, message: 'Only admins can rename the group.' });
    }

    const oldName = conversation.groupName;
    conversation.groupName = groupName.trim();
    await conversation.save();

    // Emit event
    req.io.to(conversationId).emit('groupRenamed', {
      conversationId,
      groupName: conversation.groupName,
      oldName,
    });

    await logAction(req.user.id, 'RENAME_GROUP', req, { conversationId, oldName, newName: groupName }, true);

    return res.status(200).json({
      success: true,
      groupName: conversation.groupName,
    });
  } catch (error) {
    console.error('Rename Group Error:', error);
    await logAction(req.user.id, 'RENAME_GROUP', req, { conversationId: req.params.conversationId, newName: req.body.groupName }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// 3. Update group avatar (admin only)
exports.updateGroupAvatar = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    if (!req.file) return res.status(400).json({ success: false, message: 'No image file provided.' });

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (!conversation.isGroup) return res.status(400).json({ success: false, message: 'Not a group chat.' });

    if (!isAdmin(conversation, userId)) {
      return res.status(403).json({ success: false, message: 'Only admins can change group avatar.' });
    }

    const avatarUrl = `/uploads/group-avatars/${req.file.filename}`; // adjust upload path
    conversation.groupAvatar = avatarUrl;
    await conversation.save();

    req.io.to(conversationId).emit('groupAvatarUpdated', {
      conversationId,
      groupAvatar: avatarUrl,
    });

    await logAction(req.user.id, 'UPDATE_GROUP_AVATAR', req, { conversationId, groupAvatar: avatarUrl }, true);

    return res.status(200).json({
      success: true,
      groupAvatar: avatarUrl,
    });
  } catch (error) {
    console.error('Update Group Avatar Error:', error);
    await logAction(req.user.id, 'UPDATE_GROUP_AVATAR', req, { conversationId, groupAvatar: avatarUrl }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// 4. Invite member (add user) - admin only
exports.inviteMember = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { userId: inviteeId } = req.body;
    const currentUserId = req.user.id;

    if (!inviteeId) return res.status(400).json({ success: false, message: 'User ID to invite is required.' });

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (!conversation.isGroup) return res.status(400).json({ success: false, message: 'Not a group chat.' });

    if (!isAdmin(conversation, currentUserId)) {
      return res.status(403).json({ success: false, message: 'Only admins can invite members.' });
    }

    // Check if user exists
    const userToAdd = await User.findById(inviteeId);
    if (!userToAdd) return res.status(404).json({ success: false, message: 'User not found.' });

    // Check if already a participant
    if (conversation.participants.some(id => id.toString() === inviteeId)) {
      return res.status(400).json({ success: false, message: 'User is already in the group.' });
    }

    // Add participant
    conversation.participants.push(inviteeId);
    await conversation.save();

    // Populate for event
    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'displayName email avatar');

    // Emit to all members
    req.io.to(conversationId).emit('memberAdded', {
      conversationId,
      member: userToAdd,
    });

    // Also send a system message
    const systemMessage = await Message.create({
      conversation: conversationId,
      sender: currentUserId,
      content: `${req.user.displayName} added ${userToAdd.displayName}`,
      type: 'system',
    });
    req.io.to(conversationId).emit('receiveMessage', systemMessage);

    return res.status(200).json({
      success: true,
      message: 'Member added.',
    });
  } catch (error) {
    console.error('Invite Member Error:', error);
    await logAction(req.user.id, 'INVITE_MEMBER', req, { conversationId, inviteeId }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// 5. Kick member (remove user) - admin only
exports.kickMember = async (req, res) => {
  try {
    const { conversationId, userId: memberId } = req.params;
    const currentUserId = req.user.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (!conversation.isGroup) return res.status(400).json({ success: false, message: 'Not a group chat.' });

    if (!isAdmin(conversation, currentUserId)) {
      return res.status(403).json({ success: false, message: 'Only admins can kick members.' });
    }

    // Cannot kick self (admin can leave group separately, but we'll allow)
    if (memberId === currentUserId) {
      return res.status(400).json({ success: false, message: 'You cannot kick yourself. Use leave group.' });
    }

    // Cannot kick creator? Optionally, but we'll allow.
    // Check if member exists in group
    if (!conversation.participants.some(id => id.toString() === memberId)) {
      return res.status(404).json({ success: false, message: 'User not in group.' });
    }

    // Remove member
    conversation.participants = conversation.participants.filter(id => id.toString() !== memberId);
    // Also remove from admins if they are admin
    conversation.admins = conversation.admins.filter(id => id.toString() !== memberId);
    await conversation.save();

    // Emit event
    req.io.to(conversationId).emit('memberKicked', {
      conversationId,
      userId: memberId,
    });

    // System message
    const kickedUser = await User.findById(memberId);
    const systemMessage = await Message.create({
      conversation: conversationId,
      sender: currentUserId,
      content: `${req.user.displayName} kicked ${kickedUser.displayName}`,
      type: 'system',
    });
    req.io.to(conversationId).emit('receiveMessage', systemMessage);

    return res.status(200).json({ success: true, message: 'Member kicked.' });
  } catch (error) {
    console.error('Kick Member Error:', error);
    await logAction(req.user.id, 'KICK_MEMBER', req, { conversationId, userId: memberId }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// 6. Leave group (self)
exports.leaveGroup = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (!conversation.isGroup) return res.status(400).json({ success: false, message: 'Not a group chat.' });

    if (!conversation.participants.some(id => id.toString() === userId)) {
      return res.status(400).json({ success: false, message: 'You are not a member.' });
    }

    // If user is the only admin, promote another? For simplicity, we'll allow leaving.
    // Remove user
    conversation.participants = conversation.participants.filter(id => id.toString() !== userId);
    conversation.admins = conversation.admins.filter(id => id.toString() !== userId);
    await conversation.save();

    // If no participants left, delete group? Optional.
    if (conversation.participants.length === 0) {
      await Conversation.findByIdAndDelete(conversationId);
    }

    req.io.to(conversationId).emit('memberLeft', {
      conversationId,
      userId,
    });

    // System message
    const systemMessage = await Message.create({
      conversation: conversationId,
      sender: userId,
      content: `${req.user.displayName} left the group`,
      type: 'system',
    });
    req.io.to(conversationId).emit('receiveMessage', systemMessage);
    await logAction(req.user.id, 'LEAVE_GROUP', req, { conversationId }, true); 
    return res.status(200).json({ success: true, message: 'Left group.' });
  } catch (error) {
    console.error('Leave Group Error:', error);
    await logAction(req.user.id, 'LEAVE_GROUP', req, { conversationId }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// 7. Promote/Demote admin
exports.updateAdminRole = async (req, res) => {
  try {
    const { conversationId, userId: targetUserId } = req.params;
    const { action } = req.body; // 'promote' or 'demote'
    const currentUserId = req.user.id;

    if (!['promote', 'demote'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Action must be promote or demote.' });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (!conversation.isGroup) return res.status(400).json({ success: false, message: 'Not a group chat.' });

    if (!isAdmin(conversation, currentUserId)) {
      return res.status(403).json({ success: false, message: 'Only admins can change roles.' });
    }

    // Cannot change self? We'll allow demotion, but ensure at least one admin remains.
    if (targetUserId === currentUserId && action === 'demote' && conversation.admins.length === 1) {
      return res.status(400).json({ success: false, message: 'Cannot demote the only admin.' });
    }

    if (!conversation.participants.some(id => id.toString() === targetUserId)) {
      return res.status(404).json({ success: false, message: 'User not in group.' });
    }

    if (action === 'promote') {
      if (conversation.admins.some(id => id.toString() === targetUserId)) {
        return res.status(400).json({ success: false, message: 'User is already an admin.' });
      }
      conversation.admins.push(targetUserId);
    } else { // demote
      if (!conversation.admins.some(id => id.toString() === targetUserId)) {
        return res.status(400).json({ success: false, message: 'User is not an admin.' });
      }
      conversation.admins = conversation.admins.filter(id => id.toString() !== targetUserId);
    }
    await conversation.save();

    req.io.to(conversationId).emit('adminRoleUpdated', {
      conversationId,
      userId: targetUserId,
      isAdmin: action === 'promote',
    });

    return res.status(200).json({ success: true, message: `User ${action}d.` });
  } catch (error) {
    console.error('Update Admin Role Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// 8. Get group members with roles
exports.getGroupMembers = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId)
      .populate('participants', 'displayName email avatar status lastSeen')
      .populate('admins', 'displayName email avatar');
    if (!conversation) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (!conversation.isGroup) return res.status(400).json({ success: false, message: 'Not a group chat.' });

    // Check if user is a member
    if (!conversation.participants.some(p => p._id.toString() === userId)) {
      return res.status(403).json({ success: false, message: 'You are not a member of this group.' });
    }

    const members = conversation.participants.map(user => ({
      ...user.toObject(),
      isAdmin: conversation.admins.some(admin => admin._id.toString() === user._id.toString()),
    }));

    return res.status(200).json({ success: true, members });
  } catch (error) {
    console.error('Get Group Members Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};