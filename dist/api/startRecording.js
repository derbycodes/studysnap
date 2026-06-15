"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startRecordingHandler = void 0;
const queue_1 = require("../services/queue");
const uuid_1 = require("uuid");
const startRecordingHandler = async (req, res) => {
    const { meetingUrl, displayName, durationLimit, jobId = (0, uuid_1.v4)() } = req.body;
    if (!meetingUrl || !displayName) {
        return res.status(400).json({ error: 'meetingUrl and displayName are required.' });
    }
    // Enqueue job with a 2-Hour timeout to strictly prevent zombie recordings
    // Note: BullMQ JobsOptions doesn't support 'timeout'. Moving it to the job payload.
    const job = await queue_1.botQueue.add('recording', {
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
exports.startRecordingHandler = startRecordingHandler;
