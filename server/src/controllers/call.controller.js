const callService = require('../services/call.service');
const logAction = require('../utils/logAction');


/**
 * GET /api/calls
 * Get paginated call history for the authenticated user.
 */
exports.getCallHistory = async (req, res) => {
  try {
    // Parse and validate pagination parameters
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));

    const result = await callService.getUserCalls(req.user.id, page , limit);

    // log the action (success)
    await logAction(req.user.id, 'GET_CALL_HISTORY', req, { page, limit }, true);

    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Get call history error:', error);

    // log the action (failure)
    await logAction(req.user.id, 'GET_CALL_HISTORY', req, { page, limit }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};


/**
 * GET /api/calls/:callId
 * Get details of a specific call (only if user is a participant).
 */
exports.getCallDetails = async (req, res) => {
  try {
    const { callId } = req.params;
    const call = await callService.getCallById(callId, req.user.id);
    if (!call) return res.status(404).json({ success: false, message: 'Call not found or unauthorized.' });

    // log the action (success)
    await logAction(req.user.id, 'GET_CALL_DETAILS', req, { callId }, true);

    return res.status(200).json({ success: true, call });
  } catch (error) {
    console.error('Get call details error:', error);

    // log the action (failure)
    await logAction(req.user.id, 'GET_CALL_DETAILS', req, { callId }, false);
    
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};