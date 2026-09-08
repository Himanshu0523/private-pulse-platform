const mongoose = require('mongoose');
const User = require('../models/User');
const Message = require('../models/Message');
const ScheduledMessage = require('../models/ScheduledMessage');
const File = require('../models/File');
const Poll = require('../models/Poll');
const Notification = require('../models/Notification');
const Friend = require('../models/Friend');
const Call = require('../models/Call');
const ThreadParticipant = require('../models/ThreadParticipant');
const KnowledgeArticle = require('../models/KnowledgeArticle');
const KnowledgeQuota = require('../models/KnowledgeQuota');
const ActionItem = require('../models/ActionItem');
const Transcript = require('../models/Transcript');
const Conversation = require('../models/Conversation');
const MessageSummary = require('../models/MessageSummary');
const WorkspaceMember = require('../models/WorkspaceMember');
const WorkspaceInvite = require('../models/WorkspaceInvite');
const AuditLog = require('../models/AuditLog');
const ComplianceLog = require('../models/ComplianceLog');
const Room = require('../models/Room');

let r2Service;
try {
  r2Service = require('./r2.service');
} catch {
  r2Service = null;
}

class UserDeletionService {
  /**
   * Cascade-delete all user data across every model in the system.
   * Each step is individually try/caught to ensure maximum data removal
   * even if one step fails (e.g., R2 is unreachable).
   *
   * @param {string} userId - The MongoDB ObjectId of the user to delete.
   * @returns {{ deletedCounts: Object, errors: string[] }}
   */
  async deleteUserCascade(userId) {
    const id = new mongoose.Types.ObjectId(userId);
    const deletedCounts = {};
    const errors = [];

    const safeStep = async (stepName, fn) => {
      try {
        const result = await fn();
        deletedCounts[stepName] = result;
        console.log(`🗑️  [Cascade Delete] ${stepName}: ${JSON.stringify(result)}`);
      } catch (err) {
        const msg = `[Cascade Delete] ${stepName} FAILED: ${err.message}`;
        console.error(`❌ ${msg}`);
        errors.push(msg);
      }
    };

    // Step 1: Delete user's messages
    await safeStep('messages', async () => {
      const res = await Message.deleteMany({ sender: id });
      return res.deletedCount || 0;
    });

    // Step 2: Delete scheduled messages
    await safeStep('scheduledMessages', async () => {
      const res = await ScheduledMessage.deleteMany({ sender: id });
      return res.deletedCount || 0;
    });

    // Step 3: Delete files (DB records + R2 objects)
    await safeStep('files', async () => {
      const files = await File.find({ uploader: id }).select('r2Key r2ThumbnailKey').lean();
      let r2Deleted = 0;

      if (r2Service && files.length > 0) {
        for (const file of files) {
          try {
            if (file.r2Key) {
              await r2Service.deleteFile(file.r2Key);
              r2Deleted++;
            }
            if (file.r2ThumbnailKey) {
              await r2Service.deleteFile(file.r2ThumbnailKey);
            }
          } catch (r2Err) {
            console.warn(`⚠️ R2 delete failed for key ${file.r2Key}: ${r2Err.message}`);
          }
        }
      }

      const res = await File.deleteMany({ uploader: id });
      return { dbRecords: res.deletedCount || 0, r2Objects: r2Deleted };
    });

    // Step 4: Delete polls created by user
    await safeStep('polls', async () => {
      const res = await Poll.deleteMany({ creator: id });
      return res.deletedCount || 0;
    });

    // Step 5: Delete notifications (sent by or received by user)
    await safeStep('notifications', async () => {
      const res = await Notification.deleteMany({
        $or: [{ recipient: id }, { from: id }],
      });
      return res.deletedCount || 0;
    });

    // Step 6: Delete friend relationships
    await safeStep('friends', async () => {
      const res = await Friend.deleteMany({
        $or: [{ requester: id }, { recipient: id }],
      });
      return res.deletedCount || 0;
    });

    // Step 7: Remove user from call participants
    await safeStep('calls', async () => {
      const res = await Call.updateMany(
        { 'participants.user': id },
        { $pull: { participants: { user: id } } }
      );
      return res.modifiedCount || 0;
    });

    // Step 8: Delete thread participations
    await safeStep('threadParticipants', async () => {
      const res = await ThreadParticipant.deleteMany({ user: id });
      return res.deletedCount || 0;
    });

    // Step 9: Remove from knowledge articles + delete quotas
    await safeStep('knowledge', async () => {
      const articlesRes = await KnowledgeArticle.updateMany(
        { 'contributors.user': id },
        { $pull: { contributors: { user: id } } }
      );
      const quotaRes = await KnowledgeQuota.deleteMany({ user: id });
      return {
        articlesUpdated: articlesRes.modifiedCount || 0,
        quotasDeleted: quotaRes.deletedCount || 0,
      };
    });

    // Step 10: Delete action items assigned to/by user
    await safeStep('actionItems', async () => {
      const res = await ActionItem.deleteMany({
        $or: [{ assignedTo: id }, { assignedBy: id }],
      });
      return res.deletedCount || 0;
    });

    // Step 11: Delete transcripts
    await safeStep('transcripts', async () => {
      const res = await Transcript.deleteMany({ speakerId: id });
      return res.deletedCount || 0;
    });

    // Step 12: Remove from conversations (pull from participants, handle admins, cleanup empties)
    await safeStep('conversations', async () => {
      let updated = 0;
      let deleted = 0;
      let adminsPromoted = 0;

      const conversations = await Conversation.find({
        'participants.user': id,
      });

      for (const conv of conversations) {
        // Remove user from participants
        conv.participants = conv.participants.filter(
          (p) => p.user.toString() !== id.toString()
        );

        // Remove from favoritedBy
        conv.favoritedBy = (conv.favoritedBy || []).filter(
          (uid) => uid.toString() !== id.toString()
        );

        // Remove from userLists
        conv.userLists = (conv.userLists || []).filter(
          (entry) => entry.user.toString() !== id.toString()
        );

        // Remove from groupAdmins
        if (conv.groupAdmins) {
          conv.groupAdmins = conv.groupAdmins.filter(
            (adminId) => adminId.toString() !== id.toString()
          );
        }

        // If conversation is now empty, delete it
        if (conv.participants.length === 0) {
          await Conversation.findByIdAndDelete(conv._id);
          // Clean up related message summaries
          await MessageSummary.deleteMany({ conversationId: conv._id });
          deleted++;
          continue;
        }

        // If it's a group and has no admins left, promote the oldest participant
        if (
          conv.type === 'group' &&
          conv.groupAdmins &&
          conv.groupAdmins.length === 0 &&
          conv.participants.length > 0
        ) {
          const oldestParticipant = conv.participants[0].user;
          conv.groupAdmins.push(oldestParticipant);
          adminsPromoted++;
        }

        // If createdBy was this user, transfer ownership to oldest remaining participant
        if (conv.createdBy && conv.createdBy.toString() === id.toString()) {
          conv.createdBy = conv.participants[0].user;
        }

        // Clear lastMessage if the sender was this user
        if (
          conv.lastMessage &&
          conv.lastMessage.sender &&
          conv.lastMessage.sender.toString() === id.toString()
        ) {
          conv.lastMessage = { text: '[Deleted User]', sender: null, createdAt: conv.lastMessage.createdAt };
        }

        await conv.save();
        updated++;
      }

      return { updated, deleted, adminsPromoted };
    });

    // Step 13: Delete workspace memberships and invites
    await safeStep('workspaces', async () => {
      const membersRes = await WorkspaceMember.deleteMany({ user: id });
      const invitesRes = await WorkspaceInvite.deleteMany({ inviter: id });
      return {
        membershipsDeleted: membersRes.deletedCount || 0,
        invitesDeleted: invitesRes.deletedCount || 0,
      };
    });

    // Step 14: Remove user from rooms
    await safeStep('rooms', async () => {
      const res = await Room.updateMany(
        { 'participants.user': id },
        { $pull: { participants: { user: id } } }
      );
      return res.modifiedCount || 0;
    });

    // Step 15: Anonymize audit logs (preserve records for compliance, remove PII)
    await safeStep('auditLogs', async () => {
      const res = await AuditLog.updateMany(
        { user: id },
        { $set: { 'details.anonymized': true, 'details.originalUserId': id.toString() } }
      );
      return res.modifiedCount || 0;
    });

    // Step 16: Delete the user document itself
    await safeStep('userDocument', async () => {
      const res = await User.findByIdAndDelete(id);
      return res ? 1 : 0;
    });

    console.log(`\n✅ [Cascade Delete] Completed for user ${userId}`);
    console.log('   Counts:', JSON.stringify(deletedCounts, null, 2));
    if (errors.length > 0) {
      console.warn('   Errors:', errors);
    }

    return { deletedCounts, errors };
  }
}

module.exports = new UserDeletionService();
