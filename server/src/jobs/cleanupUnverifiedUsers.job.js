const User = require('../models/User');

let intervalId = null;

/**
 * Purges unverified user accounts that were registered more than 24 hours ago.
 */
const cleanupUnverifiedUsers = async () => {
  try {
    const cutoffDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago

    const result = await User.deleteMany({
      isEmailVerified: false,
      createdAt: { $lt: cutoffDate },
    });

    if (result.deletedCount > 0) {
      console.log(`🧹 [Auto-Cleanup] Purged ${result.deletedCount} unverified account(s) older than 24 hours.`);
    }
  } catch (error) {
    console.error('❌ [Auto-Cleanup Error]: Failed to purge unverified accounts:', error.message);
  }
};

/**
 * Starts the hourly unverified user cleanup job.
 * @param {number} intervalMs - Interval in milliseconds (defaults to 1 hour = 3600000ms)
 */
const startCleanupUnverifiedUsersJob = (intervalMs = 60 * 60 * 1000) => {
  if (intervalId) return;

  // Run initial check after a short 10s delay
  const initialTimer = setTimeout(() => {
    cleanupUnverifiedUsers();
  }, 10000);
  if (initialTimer.unref) initialTimer.unref();

  // Run periodically every intervalMs
  intervalId = setInterval(() => {
    cleanupUnverifiedUsers();
  }, intervalMs);
  if (intervalId.unref) intervalId.unref();

  console.log('✅ Unverified user cleanup job scheduled (interval: 1 hour).');
};

/**
 * Stops the cleanup job (used for graceful server shutdown).
 */
const stopCleanupUnverifiedUsersJob = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
};

module.exports = {
  cleanupUnverifiedUsers,
  startCleanupUnverifiedUsersJob,
  stopCleanupUnverifiedUsersJob,
};
