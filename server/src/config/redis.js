const { redis } = require("../utils/redis");
const Redis = require("ioredis");

let pubClient;
let subClient;

const initRedis = () => {
    const redisUrl = process.env.REDIS_URL || `redis://${process.env.REDIS_PASSWORD ? `:${process.env.REDIS_PASSWORD}@` : ''}${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;
    
    const redisOptions = {
        retryStrategy(times) {
            // Stop retrying after 10 attempts to avoid consuming quotas rapidly
            if (times > 10) {
                return null;
            }
            // Exponential backoff
            return Math.min(times * 100, 3000);
        },
        maxRetriesPerRequest: 3,
    };
    
    pubClient = new Redis(redisUrl, redisOptions);
    subClient = pubClient.duplicate();

    redis.on("connect" , () => {
        console.log("Redis connected");
    });

    redis.on("error" , (err) => {
        console.error("redis error" , err);
    });

    pubClient.on("error" , (err) => {
        console.error("pubClient error" , err);
    });

    subClient.on("error" , (err) => {
        console.error("subClient error" , err);
    });
};

const getRedis = () => redis;
const getPubClient = () => pubClient;
const getSubClient = () => subClient;

module.exports = { initRedis , getRedis, getPubClient, getSubClient };