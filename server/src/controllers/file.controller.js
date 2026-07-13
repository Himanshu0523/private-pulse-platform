const Busboy = require('busboy');
const { getGridFSBucket } = require('../utils/gridfs');
const File = require('../models/File');
const Conversation = require('../models/Conversation');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');

// Helper: emit progress to a specific socket (passed from client)
const emitProgress = (socketId, io, data) => {
  if (socketId && io) {
    io.to(socketId).emit('file-upload-progress', data);
  }
};

// Upload endpoint
exports.uploadFile = async (req, res) => {
  try {
    const { conversationId, socketId } = req.query; // socketId for progress
    const userId = req.user.id;

    if (!conversationId) {
      return res.status(400).json({ success: false, message: 'Conversation ID required.' });
    }

    // Verify user is in conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const busboy = Busboy({ headers: req.headers });
    const bucket = getGridFSBucket();

    let fileInfo = {};
    let uploadStream = null;
    let fileId = new mongoose.Types.ObjectId();

    busboy.on('file', (fieldname, file, info) => {
      // Busboy v1+: info is { filename, encoding, mimeType }
      const { filename, mimeType: mimetype } = info;
      // Store metadata
      fileInfo = { filename, originalName: filename, mimetype, size: 0, gridFsId: fileId };

      // Create upload stream to GridFS
      uploadStream = bucket.openUploadStreamWithId(fileId, filename, {
        contentType: mimetype,
        metadata: { uploader: userId, conversation: conversationId },
      });

      // Listen for progress
      let uploadedBytes = 0;
      file.on('data', (chunk) => {
        uploadedBytes += chunk.length;
        if (socketId && req.io) {
          emitProgress(socketId, req.io, { uploaded: uploadedBytes });
        }
      });

      // Pipe file to GridFS
      file.pipe(uploadStream)
        .on('error', (err) => {
          console.error('Upload error:', err);
          return res.status(500).json({ success: false, message: 'Upload failed.' });
        })
        .on('finish', async () => {
          // Save metadata to File collection
          const fileDoc = await File.create({
            filename: fileInfo.filename,
            originalName: fileInfo.originalName,
            mimetype: fileInfo.mimetype,
            size: uploadStream.bytesWritten,
            gridFsId: fileId,
            uploader: userId,
            conversation: conversationId,
          });
          // Emit completion
          if (socketId && req.io) {
            emitProgress(socketId, req.io, { uploaded: uploadStream.bytesWritten, done: true });
          }
          // Notify conversation members (via socket)
          req.io.to(conversationId).emit('new-file', { file: fileDoc });
          res.status(201).json({ success: true, file: fileDoc });
        });
    });

    await logAction(req.user.id, 'UPLOAD_FILE', req, { conversationId, socketId }, false);

    busboy.on('error', (err) => {
      console.error('Busboy error:', err);
      res.status(500).json({ success: false, message: 'Upload error.' });
    });

    req.pipe(busboy);
  } catch (error) {
    console.error('File upload error:', error);
    await logAction(req.user.id, 'UPLOAD_FILE', req, { conversationId: req.query.conversationId, socketId: req.query.socketId }, false);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// Download file
exports.downloadFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user.id;

    const fileDoc = await File.findById(fileId);
    if (!fileDoc) return res.status(404).json({ success: false, message: 'File not found.' });

    // Check authorization: user must be in the conversation
    const conversation = await Conversation.findById(fileDoc.conversation);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const bucket = getGridFSBucket();
    const downloadStream = bucket.openDownloadStream(fileDoc.gridFsId);

    res.setHeader('Content-Type', fileDoc.mimetype);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileDoc.originalName)}"`);
    res.setHeader('Content-Length', fileDoc.size);

    downloadStream.pipe(res);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// Preview file (inline for images, PDF, etc.)
exports.previewFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user.id;

    const fileDoc = await File.findById(fileId);
    if (!fileDoc) return res.status(404).json({ success: false, message: 'File not found.' });

    const conversation = await Conversation.findById(fileDoc.conversation);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const bucket = getGridFSBucket();
    const downloadStream = bucket.openDownloadStream(fileDoc.gridFsId);

    res.setHeader('Content-Type', fileDoc.mimetype);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileDoc.originalName)}"`);

    downloadStream.pipe(res);
  } catch (error) {
    console.error('Preview error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// Delete file
exports.deleteFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user.id;

    const fileDoc = await File.findById(fileId);
    if (!fileDoc) return res.status(404).json({ success: false, message: 'File not found.' });

    // Only uploader or admin can delete (or check conversation admin?)
    if (fileDoc.uploader.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const bucket = getGridFSBucket();
    await bucket.delete(fileDoc.gridFsId);
    await fileDoc.deleteOne();

    await logAction(req.user.id, 'DELETE_FILE', req, { fileId }, true);

    req.io.to(fileDoc.conversation.toString()).emit('file-deleted', { fileId: fileDoc._id });

    return res.status(200).json({ success: true, message: 'File deleted.' });
  } catch (error) {
    console.error('Delete error:', error);
    await logAction(req.user.id, 'DELETE_FILE', req, { fileId: req.params.fileId }, false);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// List files for a conversation
exports.listFiles = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const files = await File.find({ conversation: conversationId })
      .populate('uploader', 'displayName email avatar')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, files });
  } catch (error) {
    console.error('List files error:', error);
    await logAction(req.user.id, 'LIST_FILES', req, { conversationId }, false);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};