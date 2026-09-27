const { redis, buildRedisUrl, buildRedisOptions } = require("../utils/redis");

let pubClient;
let subClient;
let initialized = false;

const initRedis = () => {
    if (initialized || process.env.DISABLE_REDIS === 'true' || process.env.NODE_ENV === 'test') {
        return;
    }
    initialized = true;

    // Duplicate primary client to guarantee identical auth credentials, TLS, and keepAlive settings
    pubClient = redis.duplicate();
    subClient = redis.duplicate();

    const handleRedisError = (clientName) => (err) => {
        if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE' || err?.code === 'ETIMEDOUT' || err?.message?.includes('ECONNRESET')) {
            console.warn(`[Redis ${clientName}] Connection reset by peer (${err.code || 'ECONNRESET'}). Reconnecting...`);
        } else {
            console.error(`[Redis ${clientName}] Error:`, err.message || err);
        }
    };

    redis.on("connect", () => {
        console.log("Redis main connected");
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
const getRedisClient = () => redis;
const getPubClient = () => pubClient || redis;
const getSubClient = () => subClient || redis;

module.exports = {
    initRedis,
    getRedis,
    getRedisClient,
    getPubClient,
    getSubClient,
    buildRedisUrl,
    buildRedisOptions,
};

