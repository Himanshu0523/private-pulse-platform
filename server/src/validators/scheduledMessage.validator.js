exports.validateCreate = (req, res, next) => {
  const { conversationId, scheduledFor, text, fileUrl } = req.body;
  if (!conversationId) return res.status(400).json({ success: false, message: 'conversationId is required' });
  if (!scheduledFor) return res.status(400).json({ success: false, message: 'scheduledFor is required' });
  if (!text && !fileUrl) return res.status(400).json({ success: false, message: 'Either text or file is required' });
  next();
};

exports.validateUpdate = (req, res, next) => {
  const { scheduledFor } = req.body;
  if (scheduledFor && isNaN(Date.parse(scheduledFor))) {
    return res.status(400).json({ success: false, message: 'Invalid scheduledFor date' });
  }
  next();
};