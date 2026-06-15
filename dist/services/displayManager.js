"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DisplayManager = void 0;
const fs = __importStar(require("fs"));
const MIN_DISPLAY = 99;
const MAX_DISPLAY = 1000;
class DisplayManager {
    static activeDisplays = new Set();
    /**
     * Strategically allocates an Xvfb display number making sure it avoids collision
     * with locally existing Unix sockets and globally managed active displays.
     */
    static async allocateDisplay() {
        const x11Dir = '/tmp/.X11-unix';
        let systemDisplays = new Set();
        try {
            if (fs.existsSync(x11Dir)) {
                const files = fs.readdirSync(x11Dir);
                files.forEach(file => {
                    if (file.startsWith('X')) {
                        const num = parseInt(file.substring(1), 10);
                        if (!isNaN(num)) {
                            systemDisplays.add(num);
                        }
                    }
                });
            }
        }
        catch (e) {
            console.error('Error reading /tmp/.X11-unix', e);
        }
        // Find the first free display starting from MIN_DISPLAY
        for (let i = MIN_DISPLAY; i <= MAX_DISPLAY; i++) {
            if (!systemDisplays.has(i) && !this.activeDisplays.has(i)) {
                this.activeDisplays.add(i);
                return i;
            }
        }
        throw new Error('No available Xvfb displays. System max reached.');
    }
    /**
     * Releases an Xvfb display back to the available pool.
     */
    static releaseDisplay(displayNum) {
        this.activeDisplays.delete(displayNum);
    }
}
exports.DisplayManager = DisplayManager;
