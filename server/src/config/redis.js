const { redis } = require("../utils/redis");
const Redis = require("ioredis");

let pubClient;
let subClient;

const initRedis = () => {
    const redisUrl = process.env.REDIS_URL || `redis://${process.env.REDIS_PASSWORD ? `:${process.env.REDIS_PASSWORD}@` : ''}${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;
    
    const redisOptions = {
        retryStrategy(times) {
            // Exponential backoff capped at 3s so client auto-recovers from sleep/cloud drops
            return Math.min(times * 100, 3000);
        },
        maxRetriesPerRequest: null,
        // Cloud Redis settings
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
        connectTimeout: 20000,
        // Allow longer latency on free cloud tiers (avoid artificial 5s timeouts)
        commandTimeout: 15000,
        // Reconnect on network drops
        reconnectOnError(err) {
            const targetErrors = ['ECONNRESET', 'ETIMEDOUT', 'READONLY', 'ECONNREFUSED'];
            return targetErrors.some(target => err.message.includes(target));
        },
    };
    
    pubClient = new Redis(redisUrl, redisOptions);
    subClient = pubClient.duplicate();

    redis.on("connect" , () => {
        console.log("Redis connected");
    });

    redis.on("error" , (err) => {
        console.error("redis error" , err);
    });

    pubClient.on("connect", () => {
        console.log("Redis pubClient connected");
    });

    pubClient.on("error" , (err) => {
        console.error("pubClient error" , err);
    });

    subClient.on("connect", () => {
        console.log("Redis subClient connected");
    });

    subClient.on("error" , (err) => {
        console.error("subClient error" , err);
    });
};

const getRedis = () => redis;
const getPubClient = () => pubClient;
const getSubClient = () => subClient;

module.exports = { initRedis , getRedis, getPubClient, getSubClient };