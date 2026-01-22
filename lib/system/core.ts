
import os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class System {
    static async run(command: string, cwd?: string, env: Record<string, string> = {}, onLog?: (log: string) => void) {
        const currentUser = os.userInfo().username;

        const envString = Object.entries(env)
            .map(([key, value]) => `export ${key}=${value}`)
            .join('; ');

        const prefix = envString ? `${envString}; ` : '';
        const fullCommand = `${prefix}${command}`;

        let finalCommand = fullCommand;

        if (currentUser !== 'deployer') {
            const safeCommand = fullCommand.replace(/'/g, "'\\''");
            finalCommand = `sudo -u deployer bash -c '${safeCommand}'`;
        }

        return new Promise<{ success: boolean, stdout: string, stderr: string }>((resolve) => {
            const { spawn } = require('child_process');
            const child = spawn('bash', ['-c', finalCommand], { cwd });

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
                resolve({ success: code === 0, stdout, stderr });
            });

            child.on('error', (err: any) => {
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
        const childProcess = require('child_process');
        const currentUser = os.userInfo().username;

        let finalCommand = command;

        if (currentUser !== 'deployer') {
            const safeCommand = command.replace(/'/g, "'\\''");
            finalCommand = `sudo -u deployer bash -c '${safeCommand}'`;
        }

        return new Promise<{ success: boolean, stdout: string, stderr: string }>((resolve) => {
            const child = childProcess.exec(finalCommand, { cwd }, (error: any, stdout: string, stderr: string) => {
                resolve({ success: !error, stdout, stderr: error ? error.message : stderr });
            });
            if (input) {
                child.stdin.write(input);
                child.stdin.end();
            }
        });
    }
}
