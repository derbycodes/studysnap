import express from 'express';
import { startRecordingHandler } from './api/startRecording';
import { logger } from './utils/logger';

// Boot up the worker automatically alongside the server app 
import './workers/worker';

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.post('/record', startRecordingHandler);

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK' });
});

app.listen(port, () => {
  logger.info(`Study Snap Bot API is running on port ${port}`);
});
