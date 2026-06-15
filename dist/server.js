"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const startRecording_1 = require("./api/startRecording");
const logger_1 = require("./utils/logger");
// Boot up the worker automatically alongside the server app 
require("./workers/worker");
const app = (0, express_1.default)();
const port = process.env.PORT || 3000;
app.use(express_1.default.json());
app.post('/record', startRecording_1.startRecordingHandler);
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK' });
});
app.listen(port, () => {
    logger_1.logger.info(`Study Snap Bot API is running on port ${port}`);
});
