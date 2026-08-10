const Call = require("../models/Call");
const callService = require("../services/call.service");
const logAction = require("../utils/logAction");
/**
 * GET /api/calls
 * Get paginated call history for the authenticated user.
 */
exports.getCallHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Find calls where the current user is a participant
    const filter = { 'participants.user': req.user._id };

    const [calls, total] = await Promise.all([
      Call.find(filter)
        .sort({ startedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('participants.user', 'displayName email avatar username')
        .populate('initiator', 'displayName email avatar username')
        .lean(),
      Call.countDocuments(filter),
    ]);

    res.json({
      calls,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        totalCalls: total || 0,
      },
    });
  } catch (error) {
    console.error('Fetch call history error:', error);
    res.status(500).json({ message: 'Failed to load call history' });
  }
};

/**
 * GET /api/calls/:callId
 * Get details of a specific call (only if user is a participant).
 */
exports.getCallDetails = async (req, res) => {
  try {
    const { callId } = req.params;
    const call = await callService.getCallById(callId, req.user._id);
    if (!call) return res.status(404).json({ success: false, message: 'Call not found or unauthorized.' });

    // log the action (success)
    await logAction(req.user._id, 'GET_CALL_DETAILS', req, { callId }, true);

    return res.status(200).json({ success: true, call });
  } catch (error) {
    console.error('Get call details error:', error);

    // log the action (failure)
    await logAction(req.user._id, 'GET_CALL_DETAILS', req, { callId }, false);

    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};