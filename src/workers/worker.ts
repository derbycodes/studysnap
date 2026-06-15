import { Worker, Job } from 'bullmq';
import { spawn } from 'child_process';
import { redisConnection, BOT_QUEUE_NAME } from '../services/queue';
import { logger } from '../utils/logger';
import { DisplayManager } from '../services/displayManager';
import { joinMeeting } from '../bot/joinMeeting';

const worker = new Worker(BOT_QUEUE_NAME, async (job: Job) => {
    logger.info(`Processing job ${job.id}`);
    
    // Status: INITIALIZING
    const { meetingUrl, displayName, durationLimit } = job.data;
    const jobId = job.opts.jobId || job.id as string;
    
    // 1. Allocate a strictly dedicated display for this job's xvfb
    const displayNum = await DisplayManager.allocateDisplay();
    logger.info(`Allocated display :${displayNum} for job ${jobId}`);
    
    // 2. Spawn Xvfb attached to this display
    const xvfb = spawn('Xvfb', [`:${displayNum}`, '-screen', '0', '1920x1080x24']);
    
    // Wait slightly to ensure Xvfb is up
    await new Promise(r => setTimeout(r, 1000));

    try {
        // Status: JOINING & RECORDING runs inside this function
        const result = await joinMeeting({
           meetingUrl,
           displayName,
           durationLimit,
           jobId: jobId,
           displayNum
        });
        
        logger.info(`Job ${jobId} completed. Recording URL: ${result.recordingUrl}`);
        return result;

    } catch (e: any) {
        logger.error(`Job ${jobId} failed:`, e);
        throw e;
    } finally {
        // 3. Cleanup Xvfb and locally release display map
        xvfb.kill('SIGINT');
        DisplayManager.releaseDisplay(displayNum);
    }

}, { connection: redisConnection, concurrency: 5 }); // Configurable concurrency

worker.on('completed', (job: Job, returnvalue: any) => {
    logger.info(`Worker successfully finished job ${job.id}`);
});

worker.on('failed', (job: Job | undefined, error: Error) => {
    logger.error(`Worker failed job ${job?.id}: ${error.message}`);
});
