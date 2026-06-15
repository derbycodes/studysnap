"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bullmq_1 = require("bullmq");
const child_process_1 = require("child_process");
const queue_1 = require("../services/queue");
const logger_1 = require("../utils/logger");
const displayManager_1 = require("../services/displayManager");
const joinMeeting_1 = require("../bot/joinMeeting");
const worker = new bullmq_1.Worker(queue_1.BOT_QUEUE_NAME, async (job) => {
    logger_1.logger.info(`Processing job ${job.id}`);
    // Status: INITIALIZING
    const { meetingUrl, displayName, durationLimit } = job.data;
    const jobId = job.opts.jobId || job.id;
    // 1. Allocate a strictly dedicated display for this job's xvfb
    const displayNum = await displayManager_1.DisplayManager.allocateDisplay();
    logger_1.logger.info(`Allocated display :${displayNum} for job ${jobId}`);
    // 2. Spawn Xvfb attached to this display
    const xvfb = (0, child_process_1.spawn)('Xvfb', [`:${displayNum}`, '-screen', '0', '1920x1080x24']);
    // Wait slightly to ensure Xvfb is up
    await new Promise(r => setTimeout(r, 1000));
    try {
        // Status: JOINING & RECORDING runs inside this function
        const result = await (0, joinMeeting_1.joinMeeting)({
            meetingUrl,
            displayName,
            durationLimit,
            jobId: jobId,
            displayNum
        });
        logger_1.logger.info(`Job ${jobId} completed. Recording URL: ${result.recordingUrl}`);
        return result;
    }
    catch (e) {
        logger_1.logger.error(`Job ${jobId} failed:`, e);
        throw e;
    }
    finally {
        // 3. Cleanup Xvfb and locally release display map
        xvfb.kill('SIGINT');
        displayManager_1.DisplayManager.releaseDisplay(displayNum);
    }
}, { connection: queue_1.redisConnection, concurrency: 5 }); // Configurable concurrency
worker.on('completed', (job, returnvalue) => {
    logger_1.logger.info(`Worker successfully finished job ${job.id}`);
});
worker.on('failed', (job, error) => {
    logger_1.logger.error(`Worker failed job ${job?.id}: ${error.message}`);
});
