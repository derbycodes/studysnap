"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinMeeting = joinMeeting;
const playwright_core_1 = require("playwright-core");
const logger_1 = require("../utils/logger");
const killLogic_1 = require("./killLogic");
const recorder_1 = require("./recorder");
async function joinMeeting(params) {
    let browser;
    let context;
    let page;
    let recorder = null;
    let killLogic = null;
    const bucket = process.env.S3_BUCKET || 'study-snap-records';
    const s3Key = `records/${params.jobId}/recording.mp4`;
    return new Promise(async (resolve, reject) => {
        try {
            logger_1.logger.info(`[Job ${params.jobId}] JOINING -> Launching browser on DISPLAY :${params.displayNum}`);
            const customEnv = Object.assign({}, process.env, {
                DISPLAY: `:${params.displayNum}`
            });
            browser = await playwright_core_1.chromium.launch({
                headless: false, // Must be headed to visibly render in Xvfb
                args: [
                    '--no-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-gpu',
                    '--disable-features=site-per-process',
                    '--disable-blink-features=AutomationControlled',
                    '--use-fake-ui-for-media-stream',
                    '--use-fake-device-for-media-stream',
                    `--window-size=1920,1080`,
                    '--autoplay-policy=no-user-gesture-required' // Allow media playback
                ],
                env: customEnv
            });
            context = await browser.newContext({
                viewport: { width: 1920, height: 1080 },
                userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            });
            page = await context.newPage();
            logger_1.logger.info(`[Job ${params.jobId}] Navigating to URL: ${params.meetingUrl}`);
            await page.goto(params.meetingUrl, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => {
                throw new Error('INVALID_URL');
            });
            // Simple implementation logic layer
            try {
                const urlHost = new URL(params.meetingUrl).hostname;
                if (urlHost.includes('meet.google.com') || urlHost.includes('zoom.us')) {
                    logger_1.logger.info(`[Job ${params.jobId}] Executing displayName login hooks...`);
                    // throw new Error('LOGIN_REQUIRED'); 
                }
            }
            catch (e) {
                logger_1.logger.warn(`Could not simulate display name injection smoothly on custom app provider.`);
            }
            logger_1.logger.info(`[Job ${params.jobId}] RECORDING -> Starting FFmpeg...`);
            recorder = new recorder_1.Recorder(params.displayNum, bucket, s3Key);
            await recorder.start(); // S3 stream initialized and capturing 
            const completeJob = async (reason) => {
                logger_1.logger.info(`[Job ${params.jobId}] Terminating because: ${reason}`);
                if (killLogic)
                    killLogic.cleanup();
                if (recorder)
                    await recorder.stop();
                if (browser)
                    await browser.close();
                resolve({
                    recordingUrl: `s3://${bucket}/${s3Key}`
                });
            };
            killLogic = new killLogic_1.KillLogic({
                page,
                durationLimitMs: params.durationLimit,
                onTerminate: completeJob
            });
        }
        catch (error) {
            logger_1.logger.error(`[Job ${params.jobId}] ERROR ->`, error.message);
            if (recorder)
                await recorder.stop();
            if (browser)
                await browser.close();
            reject(error);
        }
    });
}
