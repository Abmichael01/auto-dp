import fs from 'fs/promises';
import path from 'path';
import { Tail } from 'tail';

const LOGS_DIR = '/srv/auto-dp/logs';

export class LogStream {
  private static tails = new Map<string, Tail>();
  
  /**
   * Ensure logs directory exists
   */
  static async ensureLogsDir() {
    try {
      await fs.mkdir(LOGS_DIR, { recursive: true });
    } catch (error) {
      console.error('Failed to create logs directory:', error);
    }
  }

  /**
   * Get log file path for a deployment
   */
  static getLogPath(deploymentId: string): string {
    return path.join(LOGS_DIR, `${deploymentId}.log`);
  }

  /**
   * Append log content to file
   */
  static async appendLog(deploymentId: string, content: string): Promise<void> {
    await this.ensureLogsDir();
    const logPath = this.getLogPath(deploymentId);
    await fs.appendFile(logPath, content, 'utf8');
  }

  /**
   * Read entire log file
   */
  static async readLog(deploymentId: string): Promise<string> {
    try {
      const logPath = this.getLogPath(deploymentId);
      return await fs.readFile(logPath, 'utf8');
    } catch (error) {
      return '';
    }
  }

  /**
   * Start tailing a log file and call callback on new lines
   */
  static startTailing(deploymentId: string, onNewLine: (line: string) => void): void {
    const logPath = this.getLogPath(deploymentId);
    
    // Stop existing tail if any
    this.stopTailing(deploymentId);
    
    try {
      const tail = new Tail(logPath, {
        fromBeginning: false,
        follow: true,
        useWatchFile: true
      });

      tail.on('line', (line: string) => {
        onNewLine(line + '\n');
      });

      tail.on('error', (error: Error) => {
        console.error(`Tail error for ${deploymentId}:`, error);
      });

      this.tails.set(deploymentId, tail);
    } catch (error) {
      console.error(`Failed to start tailing ${deploymentId}:`, error);
    }
  }

  /**
   * Stop tailing a log file
   */
  static stopTailing(deploymentId: string): void {
    const tail = this.tails.get(deploymentId);
    if (tail) {
      tail.unwatch();
      this.tails.delete(deploymentId);
    }
  }

  /**
   * Clean up old log files (optional)
   */
  static async cleanOldLogs(daysOld: number = 7): Promise<void> {
    try {
      const files = await fs.readdir(LOGS_DIR);
      const now = Date.now();
      const maxAge = daysOld * 24 * 60 * 60 * 1000;

      for (const file of files) {
        const filePath = path.join(LOGS_DIR, file);
        const stats = await fs.stat(filePath);
        
        if (now - stats.mtimeMs > maxAge) {
          await fs.unlink(filePath);
          console.log(`Deleted old log file: ${file}`);
        }
      }
    } catch (error) {
      console.error('Failed to clean old logs:', error);
    }
  }
}
