const { redis, buildRedisUrl, buildRedisOptions } = require("../utils/redis");
const Redis = require("ioredis");

let pubClient;
let subClient;

const initRedis = () => {
    pubClient = new Redis(buildRedisUrl(), buildRedisOptions());
    subClient = pubClient.duplicate();

    const handleRedisError = (clientName) => (err) => {
        if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE' || err?.code === 'ETIMEDOUT' || err?.message?.includes('ECONNRESET')) {
            console.warn(`[Redis ${clientName}] Connection reset by peer (${err.code || 'ECONNRESET'}). Reconnecting...`);
        } else {
            console.error(`[Redis ${clientName}] Error:`, err.message || err);
        }
    };

    redis.on("connect", () => {
        console.log("Redis connected");
    });
    redis.on("error", handleRedisError("main"));

    pubClient.on("connect", () => {
        console.log("Redis pubClient connected");
    });
    pubClient.on("error", handleRedisError("pubClient"));

    subClient.on("connect", () => {
        console.log("Redis subClient connected");
    });
    subClient.on("error", handleRedisError("subClient"));
};

const getRedis = () => redis;
const getPubClient = () => pubClient;
const getSubClient = () => subClient;

module.exports = { initRedis , getRedis, getPubClient, getSubClient };
