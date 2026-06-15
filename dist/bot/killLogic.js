"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KillLogic = void 0;
const logger_1 = require("../utils/logger");
class KillLogic {
    options;
    timer;
    checkInterval;
    constructor(options) {
        this.options = options;
        this.startWatchers();
    }
    startWatchers() {
        // 1. Duration limit
        if (this.options.durationLimitMs) {
            this.timer = setTimeout(() => {
                logger_1.logger.info('Duration limit reached. Terminating recording.');
                this.options.onTerminate('DURATION_LIMIT_REACHED');
            }, this.options.durationLimitMs);
        }
        // 2. Interval checks (e.g. 0 participants for 5 mins, host ended)
        let zeroParticipantsConsecutiveTicks = 0;
        this.checkInterval = setInterval(async () => {
            try {
                if (this.options.page.isClosed()) {
                    this.cleanup();
                    return;
                }
                // Check if a "You left the meeting" or "Return to home screen" button exists
                const hostEnded = await this.options.page.evaluate(() => {
                    return document.body.innerText.includes('left the meeting') ||
                        document.body.innerText.includes('meeting has ended');
                }).catch(() => false);
                if (hostEnded) {
                    logger_1.logger.info('Host ended meeting detected.');
                    this.options.onTerminate('HOST_ENDED_MEETING');
                    this.cleanup();
                    return;
                }
                const participantCount = await this.options.page.evaluate(() => {
                    // Defaulting to 1 to simulate normal behavior if not deterministically found mapping a UI element
                    return 1;
                }).catch(() => 1);
                if (participantCount === 0) {
                    zeroParticipantsConsecutiveTicks++;
                    // 5 minutes = 300 seconds. Interval is 10s => 30 ticks.
                    if (zeroParticipantsConsecutiveTicks >= 30) {
                        logger_1.logger.info('0 participants for 5 minutes. Terminating.');
                        this.options.onTerminate('ZERO_PARTICIPANTS');
                        this.cleanup();
                        return;
                    }
                }
                else {
                    zeroParticipantsConsecutiveTicks = 0;
                }
            }
            catch (e) {
                logger_1.logger.error('Error in kill logic interval', e);
            }
        }, 10000);
    }
    cleanup() {
        if (this.timer)
            clearTimeout(this.timer);
        if (this.checkInterval)
            clearInterval(this.checkInterval);
    }
}
exports.KillLogic = KillLogic;
