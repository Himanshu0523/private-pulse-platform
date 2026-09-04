const R2Service = require('../services/r2.service');
const File = require('../models/File');
const Conversation = require('../models/Conversation');
const mongoose = require('mongoose');

// POST /api/files/upload (Direct multipart upload)
exports.uploadFile = async (req, res) => {
  try {
    const { conversationId, description } = req.body;
    const userId = req.user._id;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file provided.' });
    }

    if (!conversationId) {
      return res.status(400).json({ success: false, message: 'Conversation ID required.' });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.some(p => p.user.equals(userId))) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const fileDoc = await File.create({
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size || req.file.bytes || 0,
      r2Key: req.file.path || req.file.filename || `uploads/${Date.now()}-${req.file.originalname}`,
      uploader: userId,
      conversation: conversationId,
      description: description || '',
      status: 'ready',
    });

    await fileDoc.populate('uploader', 'displayName email avatar');

    // Notify conversation members via Socket.IO
    if (req.io) {
      req.io.to(conversationId.toString()).emit('new-file', { file: fileDoc });
    }

    res.status(201).json({
      success: true,
      file: fileDoc,
      url: req.file.path || `/uploads/${req.file.filename}`,
    });
  } catch (error) {
    console.error('Direct upload error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// POST /api/files/upload-url
exports.getUploadUrl = async (req, res) => {
  try {
    const { conversationId, fileName, fileSize, mimeType } = req.body;
    const userId = req.user._id;

    // 1. Validate
    if (!conversationId || !fileName || !fileSize || !mimeType) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.some(p => p.user.equals(userId))) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    // 2. File size and type limits
    const MAX_SIZE = 100 * 1024 * 1024; // 100MB
    if (fileSize > MAX_SIZE) {
      return res.status(400).json({ success: false, message: 'File too large.' });
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp',
                          'video/mp4', 'video/webm', 'application/pdf', 'text/plain'];
    if (!allowedTypes.includes(mimeType)) {
      return res.status(400).json({ success: false, message: 'File type not allowed.' });
    }

    // 3. Generate unique file ID and R2 key
    const fileId = new mongoose.Types.ObjectId();
    const key = `users/${userId}/files/${fileId}/${fileName}`;

    // 4. Get presigned upload URL
    const uploadUrl = await R2Service.getPresignedUploadUrl(key, mimeType, 300); // 5 min expiry

    // 5. Create a pending file record
    const fileDoc = await File.create({
      _id: fileId,
      originalName: fileName,
      mimetype: mimeType,
      size: fileSize,
      r2Key: key,
      uploader: userId,
      conversation: conversationId,
      status: 'uploading',
    });

    // 6. Return the URL and metadata to the client
    res.status(201).json({
      success: true,
      uploadUrl,
      fileId: fileDoc._id,
      key,
      expiresIn: 300,
    });
  } catch (error) {
    console.error('Upload URL generation error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};


// POST /api/files/confirm-upload
exports.confirmUpload = async (req, res) => {
  try {
    const { fileId } = req.body;
    const userId = req.user._id;

    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found.' });
    if (file.uploader.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    // Update status
    file.status = 'processing'; // or 'ready' if you skip worker processing
    await file.save();

    // Optionally trigger post-processing (thumbnails, virus scan) via webhook or queue
    // For now, just mark as ready (if you have a Worker, it will update later)

    // Notify conversation members via Socket.IO
    req.io.to(file.conversation.toString()).emit('new-file', { file });

    res.json({ success: true, file });
  } catch (error) {
    console.error('Confirm upload error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};



// GET /api/files/:fileId/download-url
exports.getDownloadUrl = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user._id;

    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found.' });

    const conversation = await Conversation.findById(file.conversation);
    if (!conversation || !conversation.participants.some(p => p.user.equals(userId))) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const downloadUrl = await R2Service.getPresignedDownloadUrl(
      file.r2Key,
      file.originalName,
      3600 // 1 hour expiry
    );

    res.json({ success: true, downloadUrl, fileName: file.originalName, size: file.size });
  } catch (error) {
    console.error('Download URL error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// GET /api/files/:fileId/preview-url
exports.getPreviewUrl = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user._id;

    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found.' });

    const conversation = await Conversation.findById(file.conversation);
    if (!conversation || !conversation.participants.some(p => p.user.equals(userId))){
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    // For preview, you might want to use a thumbnail if available, else original
    const key = file.r2ThumbnailKey || file.r2Key;
    const previewUrl = await R2Service.getPresignedPreviewUrl(key, 300); // 5 min

    res.json({ success: true, previewUrl });
  } catch (error) {
    console.error('Preview URL error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};



// DELETE /api/files/:fileId
exports.deleteFile = async (req, res) => {
  try {
    const { fileId } = req.params;
    const userId = req.user._id;

    const file = await File.findById(fileId);
    if (!file) return res.status(404).json({ success: false, message: 'File not found.' });

    if (file.uploader.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    // Delete from R2
    await R2Service.deleteFile(file.r2Key);
    if (file.r2ThumbnailKey) {
      await R2Service.deleteFile(file.r2ThumbnailKey);
    }

    // Delete from DB
    await file.deleteOne();

    // Notify conversation
    req.io.to(file.conversation.toString()).emit('file-deleted', { fileId: file._id });

    res.json({ success: true, message: 'File deleted.' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};


// GET /api/files/conversation/:conversationId
exports.listFiles = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.some(p => p.user.equals(userId))) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const files = await File.find({ conversation: conversationId })
      .populate('uploader', 'displayName email avatar')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, files });
  } catch (error) {
    console.error('List files error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// GET /api/files/my-files
exports.getMyFiles = async (req, res) => {
  try {
    const userId = req.user._id;
    const files = await File.find({ uploader: userId })
      .populate('conversation', 'groupName isGroup type')
      .populate('uploader', 'displayName email avatar')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, files });
  } catch (error) {
    console.error('Get my files error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};