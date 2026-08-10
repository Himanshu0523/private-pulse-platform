const mongoose = require('mongoose');
require('dotenv').config();

const models = {
    User: require('../models/User'),
    Conversation: require('../models/Conversation'),
    Message: require('../models/Message'),
    Notification: require('../models/Notification'),
    Friend: require('../models/Friend'),
    Call: require('../models/Call'),
    File: require('../models/File'),
    AuditLog: require('../models/AuditLog'),
};

(async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // Sync indexes for each model
        for (const [key, model] of Object.entries(models)) {
            await model.syncIndexes();
            console.log(`Indexes synced for ${key}`);
        }

        await mongoose.disconnect();
        console.log(' Done.');
    } catch (error) {
        console.error('Error connecting to MongoDB:', error);
        process.exit(1);
    }
})();