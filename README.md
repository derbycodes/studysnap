<<<<<<< HEAD
# Study Snap - Meeting Recording Bot

Automated bot to join web meetings, record audio/video via `ffmpeg` display capture, and stream the recording to S3. Support highly concurrent recordings via a robust Queue-Worker system.

## Requirements
- Docker
- Docker Compose

## Setting Up
1. Copy `.env.example` to `.env` and fill in your details (AWS credentials, Redis).
   ```bash
   cp .env.example .env
   ```
2. Run with Docker Compose (This will spin up the Bot + Worker + Redis):
   ```bash
   docker-compose up --build -d
   ```

## API Usage
You can trigger a recording job by sending a POST request to `http://localhost:3000/record`:

```bash
curl -X POST http://localhost:3000/record \
  -H "Content-Type: application/json" \
  -d '{
    "meetingUrl": "https://meet.google.com/abc-defg-hij",
    "displayName": "Study Snap Bot",
    "durationLimit": 3600000,
    "jobId": "job_12345"
  }'
```

This returns an immediate JSON response indicating the job was successfully queued.
```json
{
  "jobId": "job_12345",
  "status": "QUEUED"
}
```
The resulting `.mp4` will be streamed directly to S3 and lifecycle updates will be logged sequentially.
=======
# studysnap
>>>>>>> ff5d6e361af30db33bd2e26d995b5aa2df6909ab
