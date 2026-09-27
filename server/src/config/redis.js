const { redis, buildRedisUrl, buildRedisOptions } = require("../utils/redis");
const Redis = require("ioredis");

let pubClient;
let subClient;

const initRedis = () => {
    pubClient = new Redis(buildRedisUrl(), buildRedisOptions());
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
