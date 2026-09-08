/**
 * Database Encryption Migration Script
 * Scans existing records (e.g. sensitive user data / message content) and encrypts unencrypted values.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { encrypt, isEncrypted } = require('../services/crypto.service');

async function runEncryptionMigration() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/pulse-chat';
  console.log('[Migration] Connecting to MongoDB...');
  await mongoose.connect(mongoUri);

  console.log('[Migration] Starting encryption scan for User sensitive fields...');
  const users = await User.find({});
  let updatedCount = 0;

  for (const user of users) {
    let modified = false;
    
    // Example: Encrypt sensitive custom fields if present
    if (user.phoneNumber && !isEncrypted(user.phoneNumber)) {
      user.phoneNumber = encrypt(user.phoneNumber);
      modified = true;
    }

    if (modified) {
      await user.save();
      updatedCount++;
    }
  }

  console.log(`[Migration] Encryption migration complete. ${updatedCount} records updated.`);
  await mongoose.disconnect();
}

if (require.main === module) {
  runEncryptionMigration().catch((err) => {
    console.error('[Migration] Failed:', err);
    process.exit(1);
  });
}

module.exports = runEncryptionMigration;
