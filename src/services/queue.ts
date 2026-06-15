import { Queue } from 'bullmq';
import Redis from 'ioredis';
import 'dotenv/config';
import { logger } from '../utils/logger';

const redisHost = process.env.REDIS_HOST || '127.0.0.1';
const redisPort = parseInt(process.env.REDIS_PORT || '6379', 10);

// ioredis connection maxRetriesPerRequest needs to be null for BullMQ
export const redisConnection = new Redis(redisPort, redisHost, {
    maxRetriesPerRequest: null,
});

redisConnection.on('error', (err) => {
    logger.error('Redis connection error', err);
});

// The name of the main queue handling meeting bots
export const BOT_QUEUE_NAME = 'meeting-bot-queue';

export const botQueue = new Queue(BOT_QUEUE_NAME, {
    connection: redisConnection,
});
