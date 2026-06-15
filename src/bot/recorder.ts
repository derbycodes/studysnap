import { spawn, ChildProcess } from 'child_process';
import { logger } from '../utils/logger';
import { uploadStreamToS3 } from '../services/s3Uploader';

export class Recorder {
  private ffmpegProcess?: ChildProcess;

  constructor(private displayNum: number, private s3Bucket: string, private s3Key: string) {}

  public async start(): Promise<void> {
    logger.info(`Starting FFmpeg capture on display :${this.displayNum}`);

    // Set up S3 Upload Stream
    const { passThrough, uploadPromise } = uploadStreamToS3(this.s3Bucket, this.s3Key);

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

    this.ffmpegProcess = spawn('ffmpeg', args, { env: process.env });

    if (!this.ffmpegProcess.stdout || !this.ffmpegProcess.stderr) {
        throw new Error('Failed to attach generic IO streams to FFmpeg');
    }

    this.ffmpegProcess.stdout.pipe(passThrough);

    this.ffmpegProcess.on('exit', (code, signal) => {
      logger.info(`FFmpeg process exited with code ${code} and signal ${signal}`);
      passThrough.end(); // Complete the S3 upload successfully
    });

    this.ffmpegProcess.on('error', (err) => {
      logger.error('FFmpeg process encountered an error', err);
      passThrough.end();
    });
  }

  public async stop(): Promise<void> {
    if (this.ffmpegProcess) {
       logger.info(`Stopping FFmpeg capture on display :${this.displayNum}`);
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
