/**
 * Data Retention Auto-Purge Job
 * Nightly background job that purges messages exceeding workspace/user retention limits
 * and processes scheduled regional migrations.
 */
const Message = require('../models/Message');
const Workspace = require('../models/Workspace');
const User = require('../models/User');
const retentionConfig = require('../config/data-retention.config');

/**
 * Execute retention purge for all workspaces and user accounts.
 */
async function runRetentionPurgeJob() {
  console.log('[Retention Purge] Starting retention policy purge job...');
  const stats = { messagesPurged: 0, workspacesProcessed: 0, errors: [] };

  try {
    const workspaces = await Workspace.find({}).lean();
    
    for (const workspace of workspaces) {
      stats.workspacesProcessed++;
      const policyKey = workspace.settings?.retentionPolicy || 'forever';
      const cutoffDate = retentionConfig.getCutoffDate(policyKey);
      
      if (!cutoffDate) continue; // 'forever' policy

      try {
        const result = await Message.deleteMany({
          workspaceId: workspace._id,
          createdAt: { $lt: cutoffDate }
        });
        
        stats.messagesPurged += result.deletedCount || 0;
        if (result.deletedCount > 0) {
          console.log(`[Retention Purge] Purged ${result.deletedCount} messages from workspace ${workspace._id} (policy: ${policyKey})`);
        }
      } catch (err) {
        console.error(`[Retention Purge] Error purging workspace ${workspace._id}:`, err);
        stats.errors.push({ workspaceId: workspace._id, error: err.message });
      }
    }

    // Also purge soft-deleted users past retention window (e.g., 30 days post deletion)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const purgedUsers = await User.deleteMany({
      isDeleted: true,
      deletedAt: { $lt: thirtyDaysAgo }
    });
    
    console.log(`[Retention Purge] Complete. Workspaces checked: ${stats.workspacesProcessed}, Messages purged: ${stats.messagesPurged}, Soft-deleted users hard-purged: ${purgedUsers.deletedCount}`);
    return stats;
  } catch (error) {
    console.error('[Retention Purge] Fatal error running purge job:', error);
    throw error;
  }
}

module.exports = {
  runRetentionPurgeJob
};
