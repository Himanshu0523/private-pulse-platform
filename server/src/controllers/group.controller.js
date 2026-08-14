const Conversation = require('../models/Conversation');
const User = require('../models/User');

// 1. Create Group
exports.createGroup = async (req, res) => {
  try {
    const { groupName, participantIds } = req.body;
    const currentUserId = req.user._id;
    const participants = [currentUserId, ...participantIds].map(id => ({ user: id }));
    const conv = await Conversation.create({
      type: 'group',
      isEncrypted: false,
      groupName,
      participants,
      groupAdmins: [currentUserId],
      createdBy: currentUserId,
    });
    res.status(201).json(conv);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// 2. Rename Group
exports.renameGroup = async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    if (!conv.groupAdmins.some(id => id.equals(req.user._id))) return res.status(403).json({ message: 'Unauthorized' });
    conv.groupName = req.body.groupName;
    await conv.save();
    res.json(conv);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// 3. Upload Avatar
exports.uploadGroupAvatar = async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    if (!conv.groupAdmins.some(id => id.equals(req.user._id))) return res.status(403).json({ message: 'Unauthorized' });
    conv.groupAvatar = req.body.avatarUrl; // Assuming URL passed from file upload middleware
    await conv.save();
    res.json(conv);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// 4. Invite/Add Member
exports.inviteMember = async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    if (!conv.groupAdmins.some(id => id.equals(req.user._id))) return res.status(403).json({ message: 'Unauthorized' });
    if (!conv.participants.some(p => p.user.equals(req.body.userId))) {
      conv.participants.push({ user: req.body.userId });
      await conv.save();
    }
    res.json(conv);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// 5. Kick Member
exports.kickMember = async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    if (!conv.groupAdmins.some(id => id.equals(req.user._id))) return res.status(403).json({ message: 'Unauthorized' });
    conv.participants = conv.participants.filter(p => !p.user.equals(req.params.userId));
    conv.groupAdmins = conv.groupAdmins.filter(id => !id.equals(req.params.userId));
    await conv.save();
    res.json(conv);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// 6. Leave Group
exports.leaveGroup = async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    conv.participants = conv.participants.filter(p => !p.user.equals(req.user._id));
    conv.groupAdmins = conv.groupAdmins.filter(id => !id.equals(req.user._id));
    await conv.save();
    res.json({ message: 'Left group' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// 7. Update Admin Role
exports.updateAdminRole = async (req, res) => {
  try {
    const { conversationId, userId } = req.params;
    const { action } = req.body; // 'promote' or 'demote'
    const conv = await Conversation.findById(conversationId);
    if (!conv.groupAdmins.some(id => id.equals(req.user._id))) return res.status(403).json({ message: 'Unauthorized' });
    
    if (action === 'promote') {
      if (!conv.groupAdmins.some(id => id.equals(userId))) conv.groupAdmins.push(userId);
    } else {
      conv.groupAdmins = conv.groupAdmins.filter(id => !id.equals(userId));
    }
    await conv.save();
    res.json(conv);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// 8. Get Group Members
exports.getGroupMembers = async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId).populate('participants.user', 'displayName avatar');
    if (!conv) {
      return res.status(404).json({ message: 'Group conversation not found' });
    }
    const members = conv.participants
      .filter(p => p.user)
      .map(p => {
        const u = p.user;
        const isAdmin = conv.groupAdmins && conv.groupAdmins.some(adminId => adminId.toString() === u._id.toString());
        return {
          userId: u._id,
          displayName: u.displayName,
          avatar: u.avatar || null,
          role: isAdmin ? 'admin' : 'member'
        };
      });
    res.json(members);
  } catch (err) { res.status(500).json({ message: err.message }); }
};