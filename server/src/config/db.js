const { getGridFSBucket } = require('../utils/gridfs');
const mongoose = require('mongoose');
const dns = require("dns");

// Force reliable DNS for Atlas SRV lookups
dns.setServers(["8.8.8.8", "1.1.1.1"]); 

const connectDB = async (retries = 5, delay = 2000) => {
    const uri = process.env.MONGO_URI; 
    if (!uri) {
        throw new Error("MONGO_URI is not defined in the environment variables!");
    }

    // Handle transient connection errors gracefully without printing raw unhandled socket stack traces
    mongoose.connection.on('error', (err) => {
        if (err?.code === 'ECONNRESET' || err?.code === 'ETIMEDOUT' || err?.message?.includes('ECONNRESET')) {
            console.warn('MongoDB TCP connection reset by peer. Driver auto-reconnecting...');
        } else {
            console.error('MongoDB connection error:', err);
        }
    });

    mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected. Attempting to reconnect...');
    });

    // Initialize GridFS Bucket after connection is open (re-runs on reconnect)
    mongoose.connection.on('open', () => {
        try {
            getGridFSBucket();
            console.log("GridFS Bucket initialized successfully");
        } catch (error) {
            console.error(`Failed to initialize GridFS Bucket: ${error.message}`);
        }
    });

    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            console.log(`Connecting to MongoDB... (Attempt ${attempt}/${retries})`);
            await mongoose.connect(uri, {
                // Keep-alive: prevent Render/Atlas from dropping idle TCP connections
                socketTimeoutMS: 45000,
                serverSelectionTimeoutMS: 10000,
                heartbeatFrequencyMS: 10000,
                // Connection pool settings
                maxPoolSize: 10,
                minPoolSize: 2,
                maxIdleTimeMS: 30000,
                // TCP keep-alive to prevent ECONNRESET on long idle periods
                family: 4, // Force IPv4 (avoids IPv6 ECONNRESET on some cloud hosts)
            });
            console.log("MongoDB Connected Successfully");

            // Attach handler directly to the underlying MongoClient socket pool
            if (mongoose.connection.client) {
                mongoose.connection.client.on('error', (err) => {
                    if (err?.code === 'ECONNRESET' || err?.message?.includes('ECONNRESET')) return; // Silence raw driver stack traces
                    console.error('[MongoClient Native] Error:', err);
                });
            }

            // Seed integration catalog if empty or updated
            const { seedIntegrationCatalog } = require('../seeds/integrationCatalog.seed');
            seedIntegrationCatalog().catch(err => console.warn('[IntegrationCatalog Seed Error]:', err.message));
            
            // Sync indexes (only in development by default)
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
                console.log("Indexes synced (development mode)");
            }
            return; // Success, exit retry loop
        } catch (error) {
            console.error(`DB connection attempt ${attempt} failed: ${error.message}`);
            if (attempt === retries) {
                console.error("Max database connection retries reached. Exiting...");
                process.exit(1);
            }
            const nextDelay = delay * Math.pow(2, attempt - 1);
            console.log(`Waiting ${nextDelay}ms before next retry...`);
            await new Promise(resolve => setTimeout(resolve, nextDelay));
        }
    }
};

module.exports = connectDB;