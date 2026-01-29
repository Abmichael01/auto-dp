
import os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';

const execAsync = promisify(exec);

export class System {
    static async run(command: string, cwd?: string, env: Record<string, string> = {}, onLog?: (log: string) => void, timeoutMs: number = 300000) {
        // Local Execution Logic
        const { readJSON } = await import('../storage'); // Dynamic import to be safe
        let config;
        try { config = await readJSON<Record<string, string>>('config.json'); } catch (e) { }

        const platformUser = config?.PLATFORM_USER || 'deployer';
        const currentUser = os.userInfo().username;

        const envString = Object.entries(env)
            .map(([key, value]) => `export ${key}=${value}`)
            .join('; ');

        const prefix = envString ? `${envString}; ` : '';
        const fullCommand = `${prefix}${command}`;

        let finalCommand = fullCommand;

        if (currentUser !== platformUser && currentUser !== 'root') {
            const safeCommand = fullCommand.replace(/'/g, "'\\''");
            finalCommand = `sudo -u ${platformUser} bash -c '${safeCommand}'`;
        }

        return new Promise<{ success: boolean, stdout: string, stderr: string }>((resolve) => {
            const { spawn } = require('child_process');
            const child = spawn('bash', ['-c', finalCommand], { cwd });

            // specific timeout to prevent hangs (e.g. sudo password prompt)
            const timeout = setTimeout(() => {
                child.kill();
                resolve({ success: false, stdout: '', stderr: 'Command timed out (possible sudo password prompt or hang)' });
            }, timeoutMs);

            let stdout = '';
            let stderr = '';

            child.stdout.on('data', (data: any) => {
                const str = data.toString();
                stdout += str;
                if (onLog) onLog(str);
            });

            child.stderr.on('data', (data: any) => {
                const str = data.toString();
                stderr += str;
                if (onLog) onLog(str);
            });

            child.on('close', (code: number) => {
                clearTimeout(timeout);
                resolve({ success: code === 0, stdout, stderr });
            });

            child.on('error', (err: any) => {
                clearTimeout(timeout);
                const msg = err.message;
                if (onLog) onLog(`ERROR: ${msg}\n`);
                resolve({ success: false, stdout, stderr: msg });
            });
        });
    }

    static async runRoot(command: string, cwd?: string) {
        try {
            const { stdout, stderr } = await execAsync(command, { cwd });
            return { success: true, stdout, stderr };
        } catch {
            try {
                const safeCommand = command.replace(/'/g, "'\\''");
                const { stdout, stderr } = await execAsync(`sudo bash -c '${safeCommand}'`, { cwd });
                return { success: true, stdout, stderr };
            } catch (error: any) {
                const stdout = error.stdout || '';
                const stderr = error.stderr || error.message;
                return { success: false, stdout, stderr };
            }
        }
    }

    static async runWithInput(command: string, input: string, cwd?: string) {
        const { spawn } = require('child_process');
        const { readJSON } = await import('../storage');
        let config;
        try { config = await readJSON<Record<string, string>>('config.json'); } catch (e) { }

        const platformUser = config?.PLATFORM_USER || 'deployer';
        const currentUser = os.userInfo().username;

        let finalCommand = command;
        let args: string[] = [];

        if (currentUser !== platformUser && currentUser !== 'root') {
            const safeCommand = command.replace(/'/g, "'\\''");
            finalCommand = `sudo`;
            args = ['-u', platformUser, 'bash', '-c', safeCommand];
        } else {
            // Run directly in shell
            finalCommand = 'bash';
            args = ['-c', command];
        }

        return new Promise<{ success: boolean, stdout: string, stderr: string }>((resolve) => {
            const child = spawn(finalCommand, args, { cwd });

            let stdout = '';
            let stderr = '';

            if (input) {
                child.stdin.write(input);
                child.stdin.end();
            }

            child.stdout.on('data', (data: any) => stdout += data.toString());
            child.stderr.on('data', (data: any) => stderr += data.toString());

            child.on('close', (code: number) => {
                resolve({ success: code === 0, stdout, stderr });
            });

            child.on('error', (err: any) => {
                resolve({ success: false, stdout, stderr: err.message });
            });
        });
    }

    // FS Abstractions (kept, but local only)
    static async exists(path: string): Promise<boolean> {
        try {
            await fs.access(path);
            return true;
        } catch {
            return false;
        }
    }

    static async mkdir(path: string) {
        await fs.mkdir(path, { recursive: true });
    }

    static async writeFile(path: string, content: string) {
        await fs.writeFile(path, content);
    }

    static async readdir(path: string): Promise<string[]> {
        return await fs.readdir(path);
    }

    // Added during previous steps, keeping them
    static async readFile(path: string): Promise<string> {
        return await fs.readFile(path, 'utf-8');
    }

    static async unlink(path: string) {
        await fs.unlink(path);
    }
}
