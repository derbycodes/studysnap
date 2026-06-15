import { Request, Response } from 'express';
import { botQueue } from '../services/queue';
import { v4 as uuidv4 } from 'uuid';

export const startRecordingHandler = async (req: Request, res: Response) => {
  const { meetingUrl, displayName, durationLimit, jobId = uuidv4() } = req.body;

  if (!meetingUrl || !displayName) {
      return res.status(400).json({ error: 'meetingUrl and displayName are required.' });
  }

  // Enqueue job with a 2-Hour timeout to strictly prevent zombie recordings
  // Note: BullMQ JobsOptions doesn't support 'timeout'. Moving it to the job payload.
  const job = await botQueue.add('recording', {
      meetingUrl,
      displayName,
      durationLimit,
      timeout: 1000 * 60 * 60 * 2
  }, { 
      jobId,
      removeOnComplete: true,
      removeOnFail: false
  });

  return res.status(202).json({
      jobId: job.id,
      status: 'QUEUED'
  });
};
