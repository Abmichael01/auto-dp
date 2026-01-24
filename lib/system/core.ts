
import os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class System {
    static async run(command: string, cwd?: string, env: Record<string, string> = {}, onLog?: (log: string) => void) {
        const { readJSON } = await import('../storage'); // Dynamic import to be safe
        const config = await readJSON<Record<string, string>>('config.json');
        const platformUser = config?.PLATFORM_USER || 'deployer';
        const currentUser = os.userInfo().username;

        const envString = Object.entries(env)
            .map(([key, value]) => `export ${key}=${value}`)
            .join('; ');

        const prefix = envString ? `${envString}; ` : '';
        const fullCommand = `${prefix}${command}`;

        let finalCommand = fullCommand;

        // If we are not the target user, sudo as them
        // But if we are root, we can sudo to anyone.
        // If we represent the platform (e.g. running as 'deployer' or 'ubuntu'), 
        // and we want to run AS 'platformUser' (which might be the same).

        // Logic:
        // The goal is to enforce running as 'platformUser'.
        // If current user IS 'platformUser', run directly.
        // If current user IS NOT 'platformUser', try to sudo to 'platformUser'.

        if (currentUser !== platformUser) {
            const safeCommand = fullCommand.replace(/'/g, "'\\''");
            finalCommand = `sudo -u ${platformUser} bash -c '${safeCommand}'`;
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
        const { spawn } = require('child_process');
        const { readJSON } = await import('../storage');
        const config = await readJSON<Record<string, string>>('config.json');
        const platformUser = config?.PLATFORM_USER || 'deployer';
        const currentUser = os.userInfo().username;

        let finalCommand = command;
        let args: string[] = [];

        // Simple parsing for spawn (not perfect but robust for our usage)
        // Actually, running via bash -c is safer for complex commands
        const useShell = true;

        if (currentUser !== platformUser) {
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
}
