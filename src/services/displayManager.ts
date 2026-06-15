import * as fs from 'fs';
import * as path from 'path';

const MIN_DISPLAY = 99;
const MAX_DISPLAY = 1000;

export class DisplayManager {
  private static activeDisplays = new Set<number>();

  /**
   * Strategically allocates an Xvfb display number making sure it avoids collision
   * with locally existing Unix sockets and globally managed active displays.
   */
  static async allocateDisplay(): Promise<number> {
    const x11Dir = '/tmp/.X11-unix';
    let systemDisplays = new Set<number>();
    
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
    } catch (e) {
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
  static releaseDisplay(displayNum: number) {
    this.activeDisplays.delete(displayNum);
  }
}
