const { getGridFSBucket } = require('../utils/gridfs');
const mongoose = require('mongoose');
const dns = require("dns");

// Force reliable DNS for Atlas SRV lookups
dns.setServers(["8.8.8.8", "1.1.1.1"]); 

const connectDB = async () => {
    try {
        const uri = process.env.MONGO_URI; 
        if (!uri) {
            throw new Error("MONGO_URI is not defined in the environment variables!");
        }

        // Connect to MongoDB
        await mongoose.connect(uri);
        console.log("MongoDB Connected Successfully");
        
        // 1. Initialize GridFS Bucket after connection is open
        mongoose.connection.once('open', () => {
        getGridFSBucket(); // initializes
        });

        // 2. Sync indexes (only in developement by default)
        if (process.env.NODE_ENV === 'development') {
            // Import models to sync indexes
            const models = [
                require('../models/User'),
                require('../models/Conversation'),
                require('../models/Message'),
                require('../models/Notification'),
                require('../models/Friend'),
                require('../models/Call'),
                require('../models/File'),
                require('../models/AuditLog'),
            ];
            await Promise.all(models.map(model => model.syncIndexes()));
            console.log("Indexes synced (developement mode)");
        }
    } catch (error) {
        console.error(`DB error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;