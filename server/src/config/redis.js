const Redis = require("ioredis");

let redis;

const initRedis = () => {
    redis = new Redis(process.env.REDIS_URL);

    redis.on("connect" , () => {
        console.log("Redis connected");
    });

    redis.on("error" , (err) => {
        console.error("redis error" , err);
    });
};

const getRedis = () => redis;

module.exports = { initRedis , getRedis };