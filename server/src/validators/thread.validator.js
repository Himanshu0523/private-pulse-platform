exports.validateReply = (req, res, next) => {
    const { text, fileUrl, parentMessageId } = req.body;
    if (!text && !fileUrl) {
        return res.status(400).json({ success: false, message: 'Either text or file is required' });
    }
    if (parentMessageId && !parentMessageId.match(/^[0-9a-fA-F]{24}$/)) {
        return res.status(400).json({ success: false, message: 'Invalid parentMessageId' });
    }
    next();
};