import { S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { PassThrough } from 'stream';
import 'dotenv/config';

const s3Client = new S3Client({
  region: process.env.S3_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  },
});

/**
 * Returns a pass-through stream that can be piped into (e.g., from FFmpeg)
 * and an uploadPromise which resolves when the S3 multipart upload finishes.
 */
export const uploadStreamToS3 = (bucket: string, key: string) => {
  const passThrough = new PassThrough();

  const upload = new Upload({
    client: s3Client,
    params: {
      Bucket: bucket,
      Key: key,
      Body: passThrough,
      ContentType: 'video/mp4'
    }
  });

  return { passThrough, uploadPromise: upload.done() };
};
