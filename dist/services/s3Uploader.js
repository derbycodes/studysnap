"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadStreamToS3 = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const lib_storage_1 = require("@aws-sdk/lib-storage");
const stream_1 = require("stream");
require("dotenv/config");
const s3Client = new client_s3_1.S3Client({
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
const uploadStreamToS3 = (bucket, key) => {
    const passThrough = new stream_1.PassThrough();
    const upload = new lib_storage_1.Upload({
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
exports.uploadStreamToS3 = uploadStreamToS3;
