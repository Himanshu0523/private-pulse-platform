const { PassThrough } = require('stream');
const User = require('../models/User');
const Message = require('../models/Message');
const File = require('../models/File');
const Conversation = require('../models/Conversation');
const Friend = require('../models/Friend');
const Call = require('../models/Call');
const Poll = require('../models/Poll');
const Notification = require('../models/Notification');
const KnowledgeArticle = require('../models/KnowledgeArticle');
const ComplianceLog = require('../models/ComplianceLog');

/**
 * Converts an array of objects to CSV string.
 */
function toCSV(data, columns) {
  if (!data || data.length === 0) return '';
  const header = columns.join(',');
  const rows = data.map((row) =>
    columns
      .map((col) => {
        const val = row[col] != null ? String(row[col]) : '';
        // Escape quotes and wrap in quotes if contains comma/newline/quote
        if (val.includes(',') || val.includes('\n') || val.includes('"')) {
          return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      })
      .join(',')
  );
  return [header, ...rows].join('\n');
}

/**
 * GET /api/users/me/export
 * Exports all user data as a ZIP archive containing JSON + CSV files.
 */
exports.exportData = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    // Gather all user data
    const user = await User.findById(userId).select('-password -refreshTokens -twoFactorSecret -twoFactorBackupCodes -twoFactorTempSecret -emailVerificationToken -emailVerificationExpires').lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const [messages, files, conversations, friends, calls, polls, notifications, knowledgeArticles] =
      await Promise.all([
        Message.find({ sender: userId }).select('-blindIndexes -__v').lean(),
        File.find({ uploader: userId }).select('-__v').lean(),
        Conversation.find({ 'participants.user': userId }).select('-__v').lean(),
        Friend.find({ $or: [{ requester: userId }, { recipient: userId }] }).select('-__v').lean(),
        Call.find({ 'participants.user': userId }).select('-__v').lean(),
        Poll.find({ creator: userId }).select('-__v').lean(),
        Notification.find({ recipient: userId }).select('-__v').lean(),
        KnowledgeArticle.find({ 'contributors.user': userId }).select('-__v').lean(),
      ]);

    // Build the full JSON export
    const exportData = {
      exportDate: new Date().toISOString(),
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        bio: user.bio,
        avatar: user.avatar,
        status: user.status,
        customStatus: user.customStatus,
        createdAt: user.createdAt,
        settings: user.settings,
      },
      messages: messages.map((m) => ({
        id: m._id,
        conversationId: m.conversation,
        text: m.text || '',
        type: m.type,
        fileUrl: m.fileUrl,
        createdAt: m.createdAt,
        editedAt: m.editedAt,
        isEncrypted: m.isEncrypted,
      })),
      files: files.map((f) => ({
        id: f._id,
        originalName: f.originalName,
        mimetype: f.mimetype,
        size: f.size,
        conversationId: f.conversation,
        createdAt: f.createdAt,
      })),
      conversations: conversations.map((c) => ({
        id: c._id,
        type: c.type,
        groupName: c.groupName,
        participantCount: c.participants.length,
        createdAt: c.createdAt,
      })),
      friends: friends.map((f) => ({
        id: f._id,
        requesterId: f.requester,
        recipientId: f.recipient,
        status: f.status,
        createdAt: f.createdAt,
      })),
      calls: calls.map((c) => ({
        id: c._id,
        type: c.type,
        status: c.status,
        duration: c.duration,
        startedAt: c.startedAt,
        endedAt: c.endedAt,
        createdAt: c.createdAt,
      })),
      polls: polls.map((p) => ({
        id: p._id,
        question: p.question,
        optionCount: p.options.length,
        createdAt: p.createdAt,
      })),
      notifications: notifications.map((n) => ({
        id: n._id,
        type: n.type,
        read: n.read,
        createdAt: n.createdAt,
      })),
      knowledgeArticles: knowledgeArticles.map((a) => ({
        id: a._id,
        title: a.title,
        category: a.category,
        createdAt: a.createdAt,
      })),
    };

    // Generate CSV files
    const messagesCSV = toCSV(exportData.messages, [
      'id', 'conversationId', 'text', 'type', 'fileUrl', 'createdAt', 'editedAt', 'isEncrypted',
    ]);
    const filesCSV = toCSV(exportData.files, [
      'id', 'originalName', 'mimetype', 'size', 'conversationId', 'createdAt',
    ]);
    const callsCSV = toCSV(exportData.calls, [
      'id', 'type', 'status', 'duration', 'startedAt', 'endedAt', 'createdAt',
    ]);

    // Create ZIP archive and stream to response
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="pulse_data_export_${user.email.split('@')[0]}_${Date.now()}.zip"`
    );

    const archiverPkg = require('archiver');
    const archive = archiverPkg.ZipArchive
      ? new archiverPkg.ZipArchive({ zlib: { level: 9 } })
      : (archiverPkg.default || archiverPkg)('zip', { zlib: { level: 9 } });

    archive.on('error', (err) => {
      console.error('[Data Export] Archive error:', err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: 'Export failed.' });
      }
    });

    archive.pipe(res);

    // Add JSON
    archive.append(JSON.stringify(exportData, null, 2), {
      name: 'pulse_data_export.json',
    });

    // Add CSVs
    if (messagesCSV) {
      archive.append(messagesCSV, { name: 'messages.csv' });
    }
    if (filesCSV) {
      archive.append(filesCSV, { name: 'files.csv' });
    }
    if (callsCSV) {
      archive.append(callsCSV, { name: 'calls.csv' });
    }

    // Add README
    archive.append(
      `Pulse Platform — Data Export\n` +
      `Generated: ${new Date().toISOString()}\n` +
      `User: ${user.email}\n\n` +
      `Contents:\n` +
      `  - pulse_data_export.json: Complete data export in JSON format\n` +
      `  - messages.csv: All messages sent by you\n` +
      `  - files.csv: All files uploaded by you\n` +
      `  - calls.csv: All calls you participated in\n\n` +
      `This export was generated in compliance with GDPR Article 20 (Right to Data Portability).\n`,
      { name: 'README.txt' }
    );

    await archive.finalize();

    // Log compliance event (fire-and-forget after response is streaming)
    ComplianceLog.create({
      action: 'DATA_EXPORTED',
      performedBy: userId,
      targetUser: userId,
      targetEmail: user.email,
      details: {
        messageCount: messages.length,
        fileCount: files.length,
        conversationCount: conversations.length,
        callCount: calls.length,
      },
      ipAddress: req.ip || req.connection?.remoteAddress || null,
      userAgent: req.headers['user-agent'] || null,
    }).catch((err) => console.error('[Compliance Log Error]:', err.message));
  } catch (error) {
    console.error('[Data Export Error]:', error);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: 'An error occurred while exporting your data.',
      });
    }
  }
};
