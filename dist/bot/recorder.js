"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Recorder = void 0;
const child_process_1 = require("child_process");
const logger_1 = require("../utils/logger");
const s3Uploader_1 = require("../services/s3Uploader");
class Recorder {
    displayNum;
    s3Bucket;
    s3Key;
    ffmpegProcess;
    constructor(displayNum, s3Bucket, s3Key) {
        this.displayNum = displayNum;
        this.s3Bucket = s3Bucket;
        this.s3Key = s3Key;
    }
    async start() {
        logger_1.logger.info(`Starting FFmpeg capture on display :${this.displayNum}`);
        // Set up S3 Upload Stream
        const { passThrough, uploadPromise } = (0, s3Uploader_1.uploadStreamToS3)(this.s3Bucket, this.s3Key);
        const args = [
            '-y', // Overwrite output files
            '-video_size', '1920x1080',
            '-f', 'x11grab',
            '-draw_mouse', '0',
            '-i', `:${this.displayNum}`,
            '-f', 'pulse',
            '-i', 'default',
            '-c:v', 'libx264',
            '-preset', 'ultrafast', // Lower CPU usage
            '-pix_fmt', 'yuv420p',
            '-r', '24', // 24 fps
            '-c:a', 'aac',
            '-b:a', '128k',
            '-f', 'mp4',
            '-movflags', 'frag_keyframe+empty_moov', // Required for streaming mp4 container stdout piping
            'pipe:1' // Stream to stdout
        ];
        this.ffmpegProcess = (0, child_process_1.spawn)('ffmpeg', args, { env: process.env });
        if (!this.ffmpegProcess.stdout || !this.ffmpegProcess.stderr) {
            throw new Error('Failed to attach generic IO streams to FFmpeg');
        }
        this.ffmpegProcess.stdout.pipe(passThrough);
        this.ffmpegProcess.on('exit', (code, signal) => {
            logger_1.logger.info(`FFmpeg process exited with code ${code} and signal ${signal}`);
            passThrough.end(); // Complete the S3 upload successfully
        });
        this.ffmpegProcess.on('error', (err) => {
            logger_1.logger.error('FFmpeg process encountered an error', err);
            passThrough.end();
        });
    }
    async stop() {
        if (this.ffmpegProcess) {
            logger_1.logger.info(`Stopping FFmpeg capture on display :${this.displayNum}`);
            // Sending SIGINT cleanly stops ffmpeg allowing it to write trailing headers (crucial for MP4)
            this.ffmpegProcess.kill('SIGINT');
            // Fallback kill if it hangs
            setTimeout(() => {
                if (this.ffmpegProcess && !this.ffmpegProcess.killed) {
                    this.ffmpegProcess.kill('SIGKILL');
                }
            }, 5000);
        }
    }
}
exports.Recorder = Recorder;
