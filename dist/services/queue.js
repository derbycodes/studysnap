"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.botQueue = exports.BOT_QUEUE_NAME = exports.redisConnection = void 0;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
require("dotenv/config");
const logger_1 = require("../utils/logger");
const redisHost = process.env.REDIS_HOST || '127.0.0.1';
const redisPort = parseInt(process.env.REDIS_PORT || '6379', 10);
// ioredis connection maxRetriesPerRequest needs to be null for BullMQ
exports.redisConnection = new ioredis_1.default(redisPort, redisHost, {
    maxRetriesPerRequest: null,
});
exports.redisConnection.on('error', (err) => {
    logger_1.logger.error('Redis connection error', err);
});
// The name of the main queue handling meeting bots
exports.BOT_QUEUE_NAME = 'meeting-bot-queue';
exports.botQueue = new bullmq_1.Queue(exports.BOT_QUEUE_NAME, {
    connection: exports.redisConnection,
});
