/**
 * Data Residency & Regional Data Management Service
 * Handles region selection, data region validation, and asynchronous region migrations.
 */
const User = require('../models/User');
const Workspace = require('../models/Workspace');
const retentionConfig = require('../config/data-retention.config');

const SUPPORTED_REGIONS = retentionConfig.regionalDefaults;

/**
 * Validate whether a data region is supported.
 */
function isValidRegion(region) {
  return !!SUPPORTED_REGIONS[region?.toLowerCase()];
}

/**
 * Get data residency info for a user.
 */
async function getUserResidency(userId) {
  const user = await User.findById(userId).select('dataRegion migrationRequest email').lean();
  if (!user) throw new Error('User not found');
  
  return {
    userId: user._id,
    currentRegion: user.dataRegion || 'us',
    regionDetails: SUPPORTED_REGIONS[user.dataRegion || 'us'],
    pendingMigration: user.migrationRequest || null
  };
}

/**
 * Request a regional data migration for a user (30-day notice period).
 */
async function requestRegionMigration(userId, targetRegion) {
  if (!isValidRegion(targetRegion)) {
    throw new Error(`Invalid region: ${targetRegion}. Supported regions are: ${Object.keys(SUPPORTED_REGIONS).join(', ')}`);
  }

  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  if (user.dataRegion === targetRegion) {
    throw new Error(`User is already in region ${targetRegion}`);
  }

  const scheduledDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30-day notice
  
  user.migrationRequest = {
    targetRegion,
    requestedAt: new Date(),
    scheduledAt: scheduledDate,
    status: 'pending'
  };

  await user.save();

  return {
    message: `Data migration to ${targetRegion} requested successfully. Scheduled for completion in 30 days.`,
    migrationRequest: user.migrationRequest
  };
}

/**
 * Process pending regional data migrations.
 */
async function processPendingMigrations() {
  const now = new Date();
  const pendingUsers = await User.find({
    'migrationRequest.status': 'pending',
    'migrationRequest.scheduledAt': { $lte: now }
  });

  console.log(`[Data Residency] Processing ${pendingUsers.length} due data region migrations...`);

  for (const user of pendingUsers) {
    const target = user.migrationRequest.targetRegion;
    user.dataRegion = target;
    user.migrationRequest.status = 'completed';
    user.migrationRequest.completedAt = now;
    await user.save();
    console.log(`[Data Residency] Completed region migration for user ${user._id} to ${target}`);
  }

  return pendingUsers.length;
}

module.exports = {
  isValidRegion,
  getUserResidency,
  requestRegionMigration,
  processPendingMigrations,
  SUPPORTED_REGIONS
};
