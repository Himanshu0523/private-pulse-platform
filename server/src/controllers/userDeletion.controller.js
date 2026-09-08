const User = require('../models/User');
const ComplianceLog = require('../models/ComplianceLog');
const userDeletionService = require('../services/user-deletion.service');
const emailService = require('../services/email.service');

/**
 * DELETE /api/users/me/delete-account
 * Permanently deletes the authenticated user's account and all associated data.
 * Requires password confirmation in request body.
 */
exports.deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required to confirm account deletion.',
      });
    }

    // Fetch user with password field
    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Account deletion cancelled.',
      });
    }

    // Preserve user info for compliance log and email before deletion
    const userEmail = user.email;
    const userDisplayName = user.displayName;

    // Execute cascade deletion
    const { deletedCounts, errors } = await userDeletionService.deleteUserCascade(userId);

    // Write immutable compliance log
    await ComplianceLog.create({
      action: 'ACCOUNT_DELETED',
      performedBy: userId,
      targetUser: userId,
      targetEmail: userEmail,
      details: {
        displayName: userDisplayName,
        deletedCounts,
        errors: errors.length > 0 ? errors : undefined,
        deletedAt: new Date().toISOString(),
      },
      ipAddress: req.ip || req.connection?.remoteAddress || null,
      userAgent: req.headers['user-agent'] || null,
    });

    // Send deletion confirmation email
    emailService
      .sendAccountDeletionEmail({
        to: userEmail,
        displayName: userDisplayName,
      })
      .catch((err) =>
        console.error('[Deletion Email Error]:', err.message)
      );

    // Clear auth cookies
    res.clearCookie('refreshToken', {
      path: '/',
      httpOnly: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      secure: process.env.NODE_ENV === 'production',
    });

    return res.status(200).json({
      success: true,
      message: 'Your account and all associated data have been permanently deleted.',
      deletedCounts,
    });
  } catch (error) {
    console.error('[Delete Account Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'An error occurred while deleting your account. Please try again or contact support.',
    });
  }
};
